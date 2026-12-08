/* ============================================================
   transforms.js — applied to each ejected page's frozen OLD <main> by restore.js.
   (a) STEP-4 keep-items (yesterday's changes to retain) and (b) re-integration of
   today's wedding/services work. Every spliced fragment is recovered from a real
   commit (OLD 5ca3cb4 / YDAY 90123a4 / TODAY content) — never authored from memory.
   apply(slug, main, C) -> transformed <main> string.
   ============================================================ */
'use strict';

/* --- K7: the one FAQ item added yesterday (verbatim from 90123a4) --- */
const WEDDING_FAQ_Q = 'Do you offer wedding cars in Sydney?';
const WEDDING_FAQ_A = 'Yes. We offer a range of wedding cars and stretch limousines including Rolls Royce Phantom, Chrysler Super Stretch Limousines, Hummer Stretch Limousines, Mercedes S Class AMG Line Sedan and Mercedes Sprinter Party Limo Vans throughout Sydney.';
function faqItem(q, a) {
  return `          <div class="faq-item reveal">
            <div class="faq-item__top" role="button" tabindex="0" aria-expanded="false">
              <h3 class="faq-item__q">${q}</h3>
              <span class="faq-item__arrow" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg></span>
            </div>
            <div class="faq-item__panel"><p class="faq-item__a">${a}</p></div>
          </div>`;
}

/* --- K2: new fleet card order (front-to-back rank by image) --- */
const FLEET_RANK = [
  'fleet-hummer-green-v2', 'fleet-hummer-white-v2',          // 1) Hummers
  'fleet-mercedes-sprinter-v2',                              // 2) Sprinter
  'fleet-chrysler-gullwing-v2', 'fleet-chrysler-black-edition-v2',
  'fleet-chrysler-white-v2', 'fleet-chrysler-black-v2',     // 3) Chryslers (gullwing,BE,white,black)
  'fleet-rolls-royce-phantom-v2',                           // 4) Rolls
  'fleet-mercedes-s-class-v2',                              // 5) S Class
  'fleet-mercedes-valente-v2',                              // 6) Valente
];
function rankOf(article) {
  const m = article.match(/fleet-[a-z0-9-]+-v2/);
  const i = m ? FLEET_RANK.indexOf(m[0]) : -1;
  return i < 0 ? 999 : i;
}
function reorderFleetGrids(main) {
  return main.replace(/(<div class="fleet__grid"[^>]*>)([\s\S]*?)(<\/div>\s*<a [^>]*fleet__viewall)/g, (full, open, body, tail) => {
    const arts = body.match(/<article class="fleet-card[\s\S]*?<\/article>/g);
    if (!arts || arts.length < 2) return full;
    const sorted = arts.slice().sort((a, b) => rankOf(a) - rankOf(b));
    if (sorted.join() === arts.join()) return full;
    return open + '\n          ' + sorted.join('\n          ') + '\n        ' + tail;
  });
}

/* --- today: airport Valente -> white Chrysler super stretch (svc-show card) --- */
function airportValenteToWhiteStretch(main) {
  return main.replace(
    /<article class="fleet-card">\s*<div class="fleet-card__media"><img class="fleet-card__img" src="\/fleet-mercedes-valente-v2\.jpg"[\s\S]*?<\/article>/,
    `<article class="fleet-card">
            <div class="fleet-card__media"><img class="fleet-card__img" src="/fleet-chrysler-white-v2.jpg" alt="White Chrysler Super Stretch" loading="lazy" decoding="async"><span class="fleet-card__badge">Chrysler</span></div>
            <div class="fleet-card__body"><span class="fleet-card__brand">Chrysler</span> <span class="fleet-card__model">White Chrysler Super Stretch</span> <span class="fleet-card__capacity">Up to 10 passengers</span><div class="fleet-card__footer"><a href="/vehicle/chrysler-super-stretch-limousine/" class="btn-outline-sm">View Details</a></div></div>
          </article>`);
}

/* --- today: View Fleet button appended inside svc-show --- */
function addViewFleetButton(main, C) {
  if (/class="fleet__cta"/.test(main)) return main;
  const btn = `        <div class="fleet__cta"><a href="/fleet/" class="btn-pill btn-pill--gold btn-magnetic">View Fleet <span class="btn-pill__arrow" aria-hidden="true">${C.ARROW}</span></a></div>\n`;
  return main.replace(/(<section class="svc-show"[\s\S]*?)(\s*<\/section>)/, `$1\n${btn}    $2`);
}

/* --- today: rebuild the prose section from today's bulleted content md (two main
   blocks only, before the "Services We Provide / collection / FAQ" tail) --- */
function todaysProse(slug, C) {
  let parsed; try { parsed = C.parseMd(slug); } catch (e) { return null; }
  const stop = /^#+\s*(Services We Provide|our collection|Browse Our|Frequently Asked|FAQ|FAQs)/i;
  const drop = /^#+\s*(Call\b|Get a Free Quote|Get a quick quote)/i;
  const lines = [];
  for (const l of parsed.lines) { if (stop.test(l)) break; if (!drop.test(l)) lines.push(l); }
  return C.proseSection('Show Limousines', lines, { dropFirstH1: true });
}

const SERVICE_SLUGS = new Set([
  'airport-limo-transfers-sydney', 'cruise-transfer-sydney', 'birthday-limousine-sydney',
  'concert-limo-transfers-sydney', 'school-formal-limousine-hire-sydney', 'corporate-transfers',
  'party-limousine-hire-sydney', 'hens-party-limo-sydney',
]);

function apply(slug, main, C) {
  /* ---------- universal keep-items (any page that has the section) ---------- */
  // K5 testimonials label
  main = main.replace(/(<div class="testi__trust"><span>Trusted by<\/span>)160\+ Sydney clients/g,
    '$1190+ Five-Star reviews');
  // K4 quote field rename
  main = main.replace(/>Additional Comments</g, '>Additional Details<');
  // K7 add the wedding-cars FAQ (keep page-specific items; insert as first) —
  // EXCEPT service pages, which take the full uniform Home-page FAQ below.
  if (!SERVICE_SLUGS.has(slug) && main.includes('class="faq__list"') && !main.includes(WEDDING_FAQ_Q)) {
    main = main.replace(/(<div class="faq__list">\s*)/, `$1\n${faqItem(WEDDING_FAQ_Q, WEDDING_FAQ_A)}\n`);
  }
  // K2 fleet card order (only fires where a fleet__grid exists)
  main = reorderFleetGrids(main);

  /* ---------- service pages: keep-item How It Works + today's work ---------- */
  if (SERVICE_SLUGS.has(slug)) {
    const info = (C.SERVICE_INFO || {})[slug] || {};
    // today: full-bleed scene hero — the service photo IS the background (adds the
    // page-hero--scene modifier; CSS makes it cover the whole band, no black box).
    if (!/page-hero--scene/.test(main)) {
      main = main.replace('class="page-hero page-hero--toptext"', 'class="page-hero page-hero--toptext page-hero--scene"');
    }
    // today: rename svc-why heading -> "Why Choose Our <Service> Service"
    if (info.why) main = main.replace('Why Choose Show Limousines', info.why);
    // today: exact hero subheading (airport / cruise only)
    if (info.sub) main = main.replace(/(class="page-hero__sub">)[^<]*/, `$1${info.sub}`);
    // today: paragraphs -> bullets (rebuild prose from today's md)
    const prose = todaysProse(slug, C);
    if (prose) main = main.replace(/<section class="prose">[\s\S]*?<\/section>/, prose);
    // today: airport featured vehicle Valente -> white stretch
    if (slug === 'airport-limo-transfers-sydney') main = airportValenteToWhiteStretch(main);
    // today: View Fleet button in the vehicles ("Best for") section
    main = addViewFleetButton(main, C);
    // K3 How It Works -> yesterday's version (replaces OLD svc-steps) — already == Home page
    if (C.howItWorks) main = main.replace(/<section class="svc-steps"[\s\S]*?<\/section>/, C.howItWorks());
    // Part B: Testimonials + FAQ match the Home page across all Services pages
    if (C.HOME_TESTI) main = main.replace(/<section class="testi"[\s\S]*?<\/section>/, String(C.HOME_TESTI).replace(/^\s+/, ''));
    if (C.HOME_FAQ) main = main.replace(/<section class="faq"[\s\S]*?<\/section>/, String(C.HOME_FAQ).replace(/^\s+/, ''));
  }

  /* ---------- wedding pages: re-integrate today's bespoke sections ---------- */
  if (WEDDING_SLUGS.has(slug)) main = applyWedding(slug, main, C);

  /* ---------- Wollongong location page: no Hummer content (client request, Oct 2026) ---------- */
  if (slug === 'limo-hire-wollongong') {
    main = dropHummer(main);
    // 4 cards left: balanced 2x2 on desktop/tablet (.fleet__grid--quad in styles.css), 1 column on phones.
    main = main.replace('<div class="fleet__grid">', '<div class="fleet__grid fleet__grid--quad">');
  }

  return main;
}

/* Remove Hummer content from a page's <main>: the Hummer fleet card(s), the "stretched Hummer"
   testimonial slide (counter total follows the slide count) and the Hummer clause in the
   capacity FAQ. Site-wide chrome (nav Hummer menu, footer "Hummer Hire" link) is NOT touched —
   it lives outside <main>. Idempotent. */
function dropHummer(main) {
  main = main.replace(/\s*<article class="fleet-card[^"]*">(?:(?!<\/article>)[\s\S])*?fleet-card__badge">Hummer<(?:(?!<\/article>)[\s\S])*?<\/article>/g, '');
  main = main.replace(/\s*<div class="testi__slide[^"]*" data-slide="\d+">\s*<p class="testi__quote">Hired a stretched Hummer[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/, '');
  const slides = (main.match(/class="testi__slide[ "]/g) || []).length;
  if (slides) main = main.replace(/(<span class="testi__counter"><strong id="testiCur">01<\/strong> \/ )\d+/, `$1${String(slides).padStart(2, '0')}`);
  main = main.replace('For our stretch limousines and hummer limousines, we can fit up to 16 guests in one car.', 'For our stretch limousines, we can fit up to 10 guests in one car.');
  return main;
}

/* --- wedding re-integration (see approved merge plan) --- */
const WEDDING_SLUGS = new Set([
  'wedding-limousine-sydney', 'wedding-limousine-hire-wollongong',
]);
const PKG_PAGES = new Set(['wedding-limousine-sydney', 'wedding-limousine-hire-wollongong']);
const SYDNEY = 'wedding-limousine-sydney';
const SYDNEY_SUB = 'Luxury wedding cars, stretch limousines and professional chauffeurs for your special day.';

/* "190+ 5-Star Google Reviews | 10+ Years | 365 Days a year" trust bar under the hero,
   reusing the homepage hero stat typography (.hero__stat-num/.hero__stat-label/.hero__stat-sep). */
function statsStrip() {
  const stat = (n, l) => `<div class="hero__stat"><span class="hero__stat-num">${n}</span> <span class="hero__stat-label">${l}</span></div>`;
  const sep = '<span class="hero__stat-sep" aria-hidden="true"></span>';
  return `    <section class="wstat" aria-label="Show Limousines at a glance">
      <div class="wstat__inner reveal">
        ${stat('190+', '5-Star Google Reviews')}
        ${sep}
        ${stat('10+', 'Years')}
        ${sep}
        ${stat('365', 'Days a year')}
      </div>
    </section>`;
}

/* Walk balanced <div> blocks (the OLD intro uses nested divs the regex engine
   can't span on its own). */
function spanDiv(html, openMarker) {
  const start = html.indexOf(openMarker);
  if (start < 0) return null;
  let depth = 1; const re = /<\/?div\b[^>]*>/g; re.lastIndex = html.indexOf('>', start) + 1;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].slice(0, 2) === '</') { if (--depth === 0) return { start, end: m.index + m[0].length }; }
    else depth++;
  }
  return { start, end: html.length };
}
function extractBalancedDiv(html, openMarker) { const s = spanDiv(html, openMarker); return s ? html.slice(s.start, s.end) : ''; }
function removeBalancedDiv(html, openMarker) { const s = spanDiv(html, openMarker); return s ? html.slice(0, s.start) + html.slice(s.end) : html; }

/* Recover the OLD wvshow intro VERBATIM: the slideshow + "Book Your … Wedding Cars"
   two-column block (.wedintro) and the "Wedding Vehicles That Stand Out" text (.wstandout
   with its vehicle carousel removed). Drops the OLD packages-as-text. */
function weddingIntroSection(prose) {
  const wedintro = extractBalancedDiv(prose, '<div class="testi__grid wedintro">');
  let wstandout = extractBalancedDiv(prose, '<div class="wstandout">');
  wstandout = removeBalancedDiv(wstandout, '<div class="fleetcar"'); // drop the vehicle carousel — cards own that
  let inner = wedintro + '\n' + wstandout;
  // sharpness: explicit sizes on the slideshow imgs (~half-width two-col) before responsify
  inner = inner.replace(/(<img src="\/wedding-[^"]+\.png")/g, '$1 sizes="(max-width:900px) 92vw, 46vw"');
  return `    <section class="prose">
      <div class="beam" aria-hidden="true"></div>
      <div class="prose__inner reveal">
${inner}
      </div>
    </section>`;
}

const WOLLONGONG = 'wedding-limousine-hire-wollongong';
const FLEET_INTRO = 'Slide through our full wedding fleet — limousines, stretch Hummers, sedans and people-movers.';
const FLEET_INTRO_NO_HUMMER = 'Slide through our full wedding fleet — limousines, sedans and people-movers.';
function ourFleet(slug, C) {
  // Wollongong shows no Hummer stretch images, so its carousel drops both Hummers.
  const noHummer = slug === WOLLONGONG;
  const cars = noHummer ? C.VEHICLES.filter(v => v.badge !== 'Hummer') : C.VEHICLES;
  return C.fleetCarousel('Our Fleet', noHummer ? FLEET_INTRO_NO_HUMMER : FLEET_INTRO, cars);
}

function applyWedding(slug, main, C) {
  // Sydney only: today's exact hero subheading (others keep OLD)
  if (slug === SYDNEY) main = main.replace(/(class="page-hero__sub">)[^<]*/, `$1${SYDNEY_SUB}`);
  // Sydney + Wollongong: recovered wvshow intro ABOVE the photographed package cards, then the
  // Our-Fleet carousel beneath the cards. Wollongong drops the Hummer Stretch package + uses a
  // white-sedan photo for Platinum (no Hummer imagery).
  if (PKG_PAGES.has(slug)) {
    const pkgOpts = slug === WOLLONGONG ? { noHummerStretch: true, platinumImg: 'fleet-mercedes-s-class-v2.jpg' } : {};
    main = main.replace(/<section class="prose">[\s\S]*?<\/section>/, (prose) =>
      weddingIntroSection(prose) + '\n' + C.weddingPackages(pkgOpts) + '\n' + ourFleet(slug, C));
  }
  // Both: stats strip + why-couples strip, directly under the hero (in that order)
  main = main.replace(/(<section class="page-hero[\s\S]*?<\/section>)/, `$1\n${statsStrip()}\n${C.whyChoose()}`);
  // Both: How It Works, placed after the testimonials section
  main = main.replace(/(<section class="testi"[\s\S]*?<\/section>)/, `$1\n${C.howItWorks()}`);
  // Unify testimonials label to 190+ on wedding pages (overrides keep-item #5 here only)
  main = main.replace(/(<div class="testi__trust"><span>Trusted by<\/span>)1[6789][05]\+ Five-Star reviews/, '$1190+ Five-Star reviews');
  // Wollongong: no Hummer content at all (client request, Oct 2026)
  if (slug === WOLLONGONG) main = dropHummerWeddingCopy(dropHummer(main));
  return main;
}

/* Wollongong wedding page copy without Hummers — the client's own sentences with the Hummer
   clause cut. Idempotent. Meta descriptions are handled in applyHead(). */
function dropHummerWeddingCopy(main) {
  return main
    .replace('Wedding Limo Service, Wedding Limo Hire, Hummer Limo Hire and Wedding Car Hire', 'Wedding Limo Service, Wedding Limo Hire and Wedding Car Hire')
    .replace('our range of Wedding Limousines, Hummer Limousines and Wedding Cars', 'our range of Wedding Limousines and Wedding Cars')
    .replace('Wedding Limousine Service, Wedding Limo Hire, Hummer Wedding Limo Hire and Wedding Car Hire', 'Wedding Limousine Service, Wedding Limo Hire and Wedding Car Hire')
    .replace(FLEET_INTRO, FLEET_INTRO_NO_HUMMER)
    .replace('Chrysler Super Stretch limousines including the Gullwing, stretch Hummers, the Mercedes S-Class AMG sedan', 'Chrysler Super Stretch limousines including the Gullwing, the Mercedes S-Class AMG sedan');
}

/* <head> transforms (restore.js keeps the OLD head verbatim otherwise). */
function applyHead(slug, head) {
  if (slug === WOLLONGONG) {
    head = head.split('Chrysler super stretch Limousines, Hummer Limousines, Wedding Limo Hire').join('Chrysler super stretch Limousines, Wedding Limo Hire');
  }
  return head;
}

module.exports = { apply, applyHead, dropHummer, dropHummerWeddingCopy };
