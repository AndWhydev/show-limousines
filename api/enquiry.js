/* ============================================================
   /api/enquiry — Vercel Function
   Receives quote-form POSTs, atomically increments a sequential
   enquiry counter in Upstash Redis, formats a rich email body,
   and sends it with Resend from the client's own verified domain
   to info@showlimousines.com.au (Reply-To = the customer).

   Needs RESEND_API_KEY in the Vercel project's environment.

   Response: { success: boolean, ref?: number, message?: string }
   success:true means Resend accepted the email; the browser then
   shows the thank-you state. On failure the reserved ref is rolled
   back here (no counter gaps) and success:false is returned.
   ============================================================ */
'use strict';

// Web3Forms fallback — UNUSED since the switch to Resend (Dec 2026). Kept so
// the old browser-relay path can be restored if Resend ever has to be dropped:
// see the commented block at the end of the handler and in main.js.
// const WEB3FORMS_KEY = 'd0b81b3f-7a21-4f85-8daf-99a4816cdc69';
// const WEB3FORMS_URL = 'https://api.web3forms.com/submit';

const RESEND_URL = 'https://api.resend.com/emails';
// From = the customer's name shown against enquiries@ on the verified domain,
// so Mick's inbox lists who the enquiry is from. Not info@: sending info@ ->
// info@ made Gmail file a copy in the Sent folder.
const MAIL_FROM_ADDRESS = 'enquiries@showlimousines.com.au';
const MAIL_FROM_FALLBACK_NAME = 'Show Limousines';
const MAIL_TO = 'info@showlimousines.com.au';
const COUNTER_KEY = 'sl:enquiry_counter';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FIELD_ORDER = [
  ['phone', 'Phone'],
  ['occasion', 'Occasion'],
  ['name', 'Name'],
  ['date', 'Date of event'],
  ['email', 'Email'],
  ['pickup_time', 'Pick up time'],
  ['dropoff_time', 'Drop off time'],
  ['pickup_location', 'Pick up location'],
  ['dropoff_location', 'Drop off location'],
  ['passengers', 'Passengers'],
  ['comments', 'Comments'],
];

// ---- Spam checks (Dec 2026) ------------------------------------------------
// Bots POST straight to this endpoint and skip the page's own validation. All
// checks run before the counter is reserved and before any email is sent.
//   'spam'  -> dropped silently with the honeypot's success-style response.
//   message -> a value a real customer could submit through the form, so the
//              form shows it and they can fix it. Never a fake thank-you.
const SITE_HOSTS = ['www.showlimousines.com.au', 'showlimousines.com.au'];

// Every option used by the quote forms (wording differs slightly between
// pages). Add any new dropdown option here too, or it will be refused.
const OCCASIONS = [
  'Wedding', 'Airport Transfer', 'School Formal', "Hen's Party", "Buck's Party",
  'Birthday', 'Corporate Event', 'Concert Transfer', 'General Hire',
  'Christmas Party', 'Cruise Transfer', 'Other', 'Other – please specify',
].map(normOccasion);

function normOccasion(v) {
  return trim(v).toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ');
}

function isFromSite(req) {
  var h = req.headers || {};
  // Origin decides when present; Referer is only used when it is absent/"null".
  var source = h.origin && h.origin !== 'null' ? h.origin : h.referer;
  try { return SITE_HOSTS.indexOf(new URL(source).hostname) !== -1; }
  catch (e) { return false; }
}

// True for a real calendar date that is today or later. The form's minimum is
// the visitor's LOCAL date, so "today" here is the date in the last timezone on
// earth (UTC-12): an overseas customer booking for their today is never refused.
function isTodayOrLater(value) {
  var y, mo, d;
  var m = value.match(/^(\d{4,6})-(\d{2})-(\d{2})$/);
  if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else {
    // Old browsers without a date picker show a text box: accept dd/mm/yyyy.
    m = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return false;
    y = +m[3]; mo = +m[2]; d = +m[1];
  }
  var t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return false;
  var today = new Date(Date.now() - 12 * 3600 * 1000).toISOString().slice(0, 10);
  return t.getTime() >= Date.parse(today);
}

// Returns null when the enquiry is fine, otherwise { reason, message? }.
// No message = spam, drop silently.
function checkEnquiry(body) {
  var occasion = normOccasion(body.occasion);
  var digits = trim(body.phone).replace(/\D/g, '');

  // The form sends an empty value for its placeholder, never this text.
  if (occasion === 'select an occasion') return { reason: 'occasion placeholder' };
  if (!isTodayOrLater(trim(body.date))) return { reason: 'date' };
  // Same digit 7+ times in a row, e.g. +79990000000 or 0000000000.
  if (/(\d)\1{6}/.test(digits)) return { reason: 'phone repeated digits' };

  // 8 digits = a landline without area code. The upper limit is loose so two
  // numbers typed in the one field still get through.
  if (digits.length < 8 || digits.length > 30) {
    return { reason: 'phone length', message: 'Please check your phone number, or call us on 0422 023 413.' };
  }
  // The dropdown is not a required field on the pages, so customers can leave
  // it blank; browser translation can also change an option's value.
  if (OCCASIONS.indexOf(occasion) === -1) {
    return { reason: 'occasion', message: 'Please select an occasion from the list, or call us on 0422 023 413.' };
  }
  return null;
}

function dropAsSpam(res, reason) {
  console.warn('[enquiry] dropped as spam:', reason); // reason only, no personal details
  return res.status(200).json({ success: true, ref: null });
}

function isoToAuDate(iso) {
  // "2026-07-28" -> "28/07/2026". Anything else passes through untouched.
  if (typeof iso !== 'string') return '';
  var m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? (m[3] + '/' + m[2] + '/' + m[1]) : iso;
}

function trim(v) { return String(v == null ? '' : v).trim(); }

async function upstash(command) {
  var url = process.env.KV_REST_API_URL;
  var token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  try {
    var r = await fetch(url + '/' + command.map(encodeURIComponent).join('/'), {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token }
    });
    if (!r.ok) return null;
    var j = await r.json();
    return typeof j.result === 'number' ? j.result : null;
  } catch (e) {
    return null;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  // Only the site's own pages may use this endpoint (including the rollback).
  if (!isFromSite(req)) return dropAsSpam(res, 'origin');

  // Vercel auto-parses JSON when Content-Type: application/json.
  var body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  body = body || {};

  // Rollback branch — called by main.js on Web3Forms failure so we don't leak
  // counter gaps for enquiries that never actually landed in Mick's inbox.
  if (body.action === 'rollback') {
    await upstash(['decr', COUNTER_KEY]);
    return res.status(200).json({ success: true });
  }

  // Honeypot — silently pretend success so the bot moves on.
  if (body.botcheck) {
    return res.status(200).json({ success: true, ref: null });
  }

  var name = trim(body.name);
  var phone = trim(body.phone);
  var email = trim(body.email);
  if (!name || !phone || !email) {
    return res.status(400).json({ success: false, message: 'Name, phone and email are required.' });
  }

  var problem = checkEnquiry(body);
  if (problem && !problem.message) return dropAsSpam(res, problem.reason);
  if (problem) {
    console.warn('[enquiry] returned to customer:', problem.reason);
    return res.status(400).json({ success: false, message: problem.message });
  }

  var ref = await upstash(['incr', COUNTER_KEY]);

  var occasion = trim(body.occasion) || 'General enquiry';
  var auDate = isoToAuDate(trim(body.date));
  var submittedFrom = trim(body.submitted_from) || '(unknown page)';

  // Every supplied field as its own "Label: value" line — no preamble.
  // Inbox previews only surface the first characters of the body, so the
  // very first line has to carry Phone (Mick's primary triage signal).
  var lines = [];
  FIELD_ORDER.forEach(function (pair) {
    var key = pair[0], label = pair[1];
    var val = key === 'date' ? auDate : trim(body[key]);
    if (!val) return;
    lines.push(label + ': ' + val);
  });
  lines.push('');
  lines.push('— — —');
  lines.push('Enquiry ' + (ref ? '#' + ref : '(ref unavailable)') + ' · Submitted from: ' + submittedFrom);
  var enquiryBody = lines.join('\n');

  // Subject packs ref + date + name + phone + occasion so Mick can triage from
  // the inbox list without opening the email. Kills Gmail threading too.
  var subjectParts = [];
  if (ref) subjectParts.push('#' + ref);
  if (auDate) subjectParts.push(auDate);
  subjectParts.push(name);
  if (phone) subjectParts.push(phone);
  if (occasion) subjectParts.push(occasion);
  var subject = subjectParts.join(' · ');

  // Send with Resend. Plain-text body, exactly the composed message above —
  // the same subject and body Web3Forms used to deliver. Reply-To = customer
  // (omitted when the address doesn't look valid), so Mick's Reply button
  // goes straight to them.
  var mail = {
    from: formatFrom(name),
    to: [MAIL_TO],
    subject: subject,
    text: enquiryBody,
  };
  if (EMAIL_RE.test(email)) mail.reply_to = email;

  var sent = await sendResend(mail);
  if (!sent.ok) {
    // The ref was reserved but the email never went out — give it back so the
    // numbering has no gap (same rule the browser-side rollback used to apply).
    if (ref) await upstash(['decr', COUNTER_KEY]);
    console.error('[enquiry] Resend send failed:', sent.status, sent.error);
    return res.status(502).json({
      success: false,
      message: 'Email delivery failed — please try again or call us on 0422 023 413.'
    });
  }

  return res.status(200).json({ success: true, ref: ref });

  /* ---- Web3Forms fallback (UNUSED) ----------------------------------------
     Web3Forms' free tier blocks server-to-server POSTs, so the old flow
     returned the composed payload and main.js relayed it from the browser.
     To restore: uncomment WEB3FORMS_KEY/URL above, replace the Resend send
     above with this return, and uncomment the relay block in main.js.

  var payload = {
    access_key: WEB3FORMS_KEY,
    subject: subject,
    from_name: name,
    message: enquiryBody,
  };
  if (EMAIL_RE.test(email)) payload.replyto = email;

  return res.status(200).json({
    success: true,
    ref: ref,
    submit_to: { url: WEB3FORMS_URL, payload: payload }
  });
  ------------------------------------------------------------------------- */
};

// Build `"Display Name" <address>` safely: drop CR/LF and other control
// characters (header injection), escape backslash and double quote, and always
// quote the name so commas, angle brackets, @ and the like can't split it into
// extra addresses.
function formatFrom(displayName) {
  var clean = String(displayName == null ? '' : displayName)
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);
  if (!clean) clean = MAIL_FROM_FALLBACK_NAME;
  return '"' + clean.replace(/[\\"]/g, '\\$&') + '" <' + MAIL_FROM_ADDRESS + '>';
}

async function sendResend(mail) {
  var key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, status: 0, error: 'RESEND_API_KEY is not set' };
  var headers = { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };
  try {
    var r = await fetch(RESEND_URL, { method: 'POST', headers: headers, body: JSON.stringify(mail) });
    if (r.ok) return { ok: true, status: r.status };
    var t = '';
    try { t = await r.text(); } catch (e) {}
    return { ok: false, status: r.status, error: t.slice(0, 300) };
  } catch (e) {
    return { ok: false, status: 0, error: String(e && e.message || e) };
  }
}
