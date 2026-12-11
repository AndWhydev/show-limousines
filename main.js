    /* ============================================================
       Core init — Lenis, scroll reveals, cursor, magnetic, hero 3D,
       testimonials, how-it-works accordion, FAQ accordion, nav,
       quote form, time-dropdown population.
       ============================================================ */
    (function () {
      'use strict';
      function ready(fn){ if(document.readyState!=='loading'){fn()} else {document.addEventListener('DOMContentLoaded',fn)} }

      ready(function () {
        if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
          gsap.registerPlugin(ScrollTrigger);
        }

        // -------- Lenis smooth scroll (GSAP ticker as the SOLE driver) --------
        var lenis = null;
        if (typeof Lenis !== 'undefined') {
          lenis = new Lenis({
            duration: 1.1,
            easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
            smoothTouch: false,
            lerp: 0.1
          });
          if (typeof ScrollTrigger !== 'undefined') {
            lenis.on('scroll', ScrollTrigger.update);
            gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
            gsap.ticker.lagSmoothing(0);
          } else {
            (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })();
          }
          window.__lenis = lenis;
        }

        // -------- Scroll reveals --------
        if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
          gsap.utils.toArray('.reveal').forEach(function (el) {
            gsap.fromTo(el, { y: 50, opacity: 0 }, {
              y: 0, opacity: 1, duration: 0.8, ease: 'power3.out',
              scrollTrigger: { trigger: el, start: 'top 82%', toggleActions: 'play none none none' }
            });
          });
        }

        // -------- Custom cursor (desktop only) --------
        (function initCursor() {
          if (window.matchMedia('(hover: none)').matches) return;
          var dot = document.createElement('div');
          var ring = document.createElement('div');
          dot.id = 'c-dot'; ring.id = 'c-ring';
          document.body.appendChild(dot); document.body.appendChild(ring);
          var mx = 0, my = 0, rx = 0, ry = 0;
          document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; });
          (function tick() {
            dot.style.transform = 'translate(' + (mx - 4) + 'px,' + (my - 4) + 'px)';
            rx += (mx - rx) * 0.1; ry += (my - ry) * 0.1;
            ring.style.transform = 'translate(' + (rx - 20) + 'px,' + (ry - 20) + 'px)';
            requestAnimationFrame(tick);
          })();
          document.querySelectorAll('a,button,[data-hover]').forEach(function (el) {
            el.addEventListener('mouseenter', function () { dot.classList.add('is-hover'); ring.classList.add('is-hover'); });
            el.addEventListener('mouseleave', function () { dot.classList.remove('is-hover'); ring.classList.remove('is-hover'); });
          });
        })();

        // -------- Magnetic buttons --------
        if (typeof gsap !== 'undefined') {
          document.querySelectorAll('.btn-magnetic').forEach(function (btn) {
            btn.addEventListener('mousemove', function (e) {
              var r = btn.getBoundingClientRect();
              gsap.to(btn, {
                x: (e.clientX - r.left - r.width / 2) * 0.28,
                y: (e.clientY - r.top - r.height / 2) * 0.28,
                duration: 0.35, ease: 'power2.out'
              });
            });
            btn.addEventListener('mouseleave', function () {
              gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1,0.4)' });
            });
          });
        }

        // -------- Hero heading split animation --------
        (function initHeroHeading() {
          var h = document.getElementById('heroHeading');
          if (!h) return;
          var text = h.textContent.trim();
          var words = text.split(/\s+/);
          h.innerHTML = words.map(function (w) {
            return '<span class="w"><span>' + w + '</span></span>';
          }).join(' ');
          requestAnimationFrame(function () { h.classList.add('is-in'); });
        })();

        // -------- Keep --header-height in sync with the fixed nav --------
        (function syncHeaderHeight() {
          var nav = document.querySelector('.nav-wrap');
          if (!nav) return;
          function set() {
            document.documentElement.style.setProperty('--header-height', nav.offsetHeight + 'px');
          }
          set();
          window.addEventListener('resize', set, { passive: true });
          window.addEventListener('load', set);
        })();

        // -------- Hero background video (autoplay/loop; respects reduced motion) --------
        (function initHeroVideo() {
          var video = document.getElementById('heroVideo');
          if (!video) return;
          var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (reduce) {
            // Show the poster instead of playing the video
            video.removeAttribute('autoplay');
            video.removeAttribute('loop');
            try { video.pause(); video.currentTime = 0; } catch (e) {}
            return;
          }
          video.muted = true;
          var play = video.play && video.play();
          if (play && play.catch) play.catch(function () {});
        })();

        // -------- Footer subscribe --------
        (function initFootSub() {
          var form = document.getElementById('footSubForm');
          var note = document.getElementById('footSubNote');
          var input = document.getElementById('footEmail');
          if (!form || !note || !input) return;
          form.addEventListener('submit', function (e) {
            e.preventDefault();
            var email = (input.value || '').trim();
            var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
            if (!ok) {
              note.textContent = 'Please enter a valid email address.';
              note.style.color = '#ff8c7a';
              input.focus();
              return;
            }
            note.textContent = "Thanks — we'll be in touch with offers soon.";
            note.style.color = '#C9A84C';
            input.value = '';
          });
        })();

        // -------- Testimonial cycler --------
        (function initTestimonials() {
          var slides = document.querySelectorAll('.testi__slide');
          var prev = document.getElementById('testiPrev');
          var next = document.getElementById('testiNext');
          var cur = document.getElementById('testiCur');
          if (!slides.length) return;
          var i = 0;
          var auto = null;
          function show(n) {
            i = (n + slides.length) % slides.length;
            slides.forEach(function (s, idx) { s.classList.toggle('is-active', idx === i); });
            if (cur) cur.textContent = String(i + 1).padStart(2, '0');
          }
          function step(d) { show(i + d); reset(); }
          function reset() { if (auto) clearInterval(auto); auto = setInterval(function () { show(i + 1); }, 7000); }
          if (prev) prev.addEventListener('click', function () { step(-1); });
          if (next) next.addEventListener('click', function () { step(1); });
          reset();
        })();

        // -------- Wedding vehicle showcase slider --------
        (function initVehicleShowcase() {
          var root = document.querySelector('.wvshow');
          if (!root) return;
          var slides = root.querySelectorAll('.wvshow__slide');
          if (!slides.length) return;
          var dotsWrap = root.querySelector('.wvshow__dots');
          var prevBtn = root.querySelector('.wvshow__btn--prev');
          var nextBtn = root.querySelector('.wvshow__btn--next');
          var i = 0, auto = null, dots = [];
          slides.forEach(function (s, idx) {
            var d = document.createElement('button');
            d.type = 'button';
            d.className = 'wvshow__dot' + (idx === 0 ? ' is-active' : '');
            var img = s.querySelector('img');
            d.setAttribute('aria-label', img ? img.getAttribute('alt') : ('Vehicle ' + (idx + 1)));
            d.addEventListener('click', function () { show(idx); resetTimer(); });
            if (dotsWrap) dotsWrap.appendChild(d);
            dots.push(d);
          });
          function show(n) {
            i = (n + slides.length) % slides.length;
            slides.forEach(function (s, idx) { s.classList.toggle('is-active', idx === i); });
            dots.forEach(function (d, idx) { d.classList.toggle('is-active', idx === i); });
          }
          function step(d) { show(i + d); resetTimer(); }
          function resetTimer() { if (auto) clearInterval(auto); auto = setInterval(function () { show(i + 1); }, 4500); }
          if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
          if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });
          show(0);
          resetTimer();
        })();

        // -------- Fleet carousel (shows 3 vehicles, slides through all) --------
        (function initFleetCarousel() {
          var root = document.querySelector('.fleetcar');
          if (!root) return;
          var viewport = root.querySelector('.fleetcar__viewport');
          var track = root.querySelector('.fleetcar__track');
          var cards = track ? track.querySelectorAll('.fleet-card') : [];
          if (!cards.length) return;
          var prevBtn = root.querySelector('.fleetcar__btn--prev');
          var nextBtn = root.querySelector('.fleetcar__btn--next');
          var i = 0, auto = null;
          function step() {
            var gap = parseFloat(getComputedStyle(track).columnGap) || 24;
            return cards[0].getBoundingClientRect().width + gap;
          }
          function perView() { return Math.max(1, Math.round(viewport.clientWidth / step())); }
          function maxIndex() { return Math.max(0, cards.length - perView()); }
          function go(n) {
            var mx = maxIndex();
            i = n > mx ? 0 : (n < 0 ? mx : n);
            track.style.transform = 'translateX(' + (-i * step()) + 'px)';
          }
          function resetTimer() { if (auto) clearInterval(auto); auto = setInterval(function () { go(i + 1); }, 4500); }
          if (prevBtn) prevBtn.addEventListener('click', function () { go(i - 1); resetTimer(); });
          if (nextBtn) nextBtn.addEventListener('click', function () { go(i + 1); resetTimer(); });
          window.addEventListener('resize', function () { go(Math.min(i, maxIndex())); });
          go(0);
          resetTimer();
        })();

        // -------- Photo gallery carousel(s): manual arrows + swipe --------
        (function initGalleryCarousels() {
          document.querySelectorAll('.galcar').forEach(function (root) {
            var viewport = root.querySelector('.galcar__viewport');
            var track = root.querySelector('.galcar__track');
            var slides = track ? track.querySelectorAll('.galcar__slide') : [];
            if (!slides.length) return;
            var prevBtn = root.querySelector('.galcar__btn--prev');
            var nextBtn = root.querySelector('.galcar__btn--next');
            var i = 0;
            function step() {
              var gap = parseFloat(getComputedStyle(track).columnGap) || 20;
              return slides[0].getBoundingClientRect().width + gap;
            }
            function perView() { return Math.max(1, Math.round(viewport.clientWidth / step())); }
            function maxIndex() { return Math.max(0, slides.length - perView()); }
            function go(n) {
              var mx = maxIndex();
              i = n > mx ? 0 : (n < 0 ? mx : n);
              track.style.transform = 'translateX(' + (-i * step()) + 'px)';
            }
            if (prevBtn) prevBtn.addEventListener('click', function () { go(i - 1); });
            if (nextBtn) nextBtn.addEventListener('click', function () { go(i + 1); });
            window.addEventListener('resize', function () { go(Math.min(i, maxIndex())); });
            // Touch / swipe support
            var x0 = null;
            viewport.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
            viewport.addEventListener('touchend', function (e) {
              if (x0 === null) return;
              var dx = e.changedTouches[0].clientX - x0;
              if (Math.abs(dx) > 40) { go(dx < 0 ? i + 1 : i - 1); }
              x0 = null;
            });
            go(0);
          });
        })();

        // -------- Review cards: per-card "Read more" toggle --------
        (function initReviewCards() {
          var cards = document.querySelectorAll('.wrev-card');
          if (!cards.length) return;
          function evaluate() {
            cards.forEach(function (card) {
              var text = card.querySelector('.wrev-card__text');
              var btn = card.querySelector('.wrev-card__more');
              if (!text || !btn) return;
              if (!text.classList.contains('is-clamped')) return; // already expanded by user
              btn.hidden = (text.scrollHeight - text.clientHeight <= 4);
            });
          }
          cards.forEach(function (card) {
            var text = card.querySelector('.wrev-card__text');
            var btn = card.querySelector('.wrev-card__more');
            if (!text || !btn) return;
            btn.addEventListener('click', function () {
              var clamped = text.classList.toggle('is-clamped');
              btn.textContent = clamped ? 'Read more' : 'Read less';
              btn.setAttribute('aria-expanded', String(!clamped));
            });
          });
          evaluate();
          window.addEventListener('load', evaluate);
        })();

        // -------- How-it-works accordion --------
        (function initHowAccordion() {
          var rows = document.querySelectorAll('.how-row');
          if (!rows.length) return;
          function toggle(row) {
            var willOpen = !row.classList.contains('is-open');
            rows.forEach(function (r) {
              r.classList.remove('is-open');
              var top = r.querySelector('.how-row__top');
              if (top) top.setAttribute('aria-expanded', 'false');
            });
            if (willOpen) {
              row.classList.add('is-open');
              var top = row.querySelector('.how-row__top');
              if (top) top.setAttribute('aria-expanded', 'true');
            }
          }
          rows.forEach(function (row) {
            var top = row.querySelector('.how-row__top');
            if (!top) return;
            top.addEventListener('click', function () { toggle(row); });
            top.addEventListener('keydown', function (e) {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(row); }
            });
          });
        })();

        // -------- FAQ accordion --------
        (function initFAQ() {
          var items = document.querySelectorAll('.faq-item');
          if (!items.length) return;
          function toggle(item) {
            var willOpen = !item.classList.contains('is-open');
            items.forEach(function (i) {
              i.classList.remove('is-open');
              var top = i.querySelector('.faq-item__top');
              if (top) top.setAttribute('aria-expanded', 'false');
            });
            if (willOpen) {
              item.classList.add('is-open');
              var top = item.querySelector('.faq-item__top');
              if (top) top.setAttribute('aria-expanded', 'true');
            }
          }
          items.forEach(function (item) {
            var top = item.querySelector('.faq-item__top');
            if (!top) return;
            top.addEventListener('click', function () { toggle(item); });
            top.addEventListener('keydown', function (e) {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(item); }
            });
          });
        })();

        // -------- Quote form: fetch-based submit with inline thank-you + second form --------
        (function initQuoteForm() {
          // 15-min intervals from 06:00 → 05:45 next day (24-hr cycle).
          function buildTimes() {
            var list = [];
            for (var h = 6; h < 24; h++) for (var m = 0; m < 60; m += 15) list.push({ h: h, m: m });
            for (var h2 = 0; h2 < 6; h2++) for (var m2 = 0; m2 < 60; m2 += 15) list.push({ h: h2, m: m2 });
            return list;
          }
          function fmtTime(t) {
            var mm = t.m < 10 ? '0' + t.m : String(t.m);
            var period = t.h >= 12 ? 'PM' : 'AM';
            var h12 = t.h % 12; if (h12 === 0) h12 = 12;
            return h12 + ':' + mm + ' ' + period;
          }
          function populateTimes(sel) {
            if (!sel || sel.dataset.timesPopulated === '1') return;
            sel.dataset.timesPopulated = '1';
            var opt0 = document.createElement('option');
            opt0.value = ''; opt0.textContent = 'Select a time';
            sel.appendChild(opt0);
            buildTimes().forEach(function (t) {
              var o = document.createElement('option');
              o.value = fmtTime(t); o.textContent = fmtTime(t);
              sel.appendChild(o);
            });
          }

          function wireForm(form) {
            if (!form || form.dataset.wired === '1') return;
            form.dataset.wired = '1';

            populateTimes(form.querySelector('select[name="pickup_time"]'));
            populateTimes(form.querySelector('select[name="dropoff_time"]'));

            // Stamp the page the enquiry was sent from (before submit fires).
            var fromEl = form.querySelector('input[name="submitted_from"]');
            if (fromEl) {
              var label = (document.title || 'Show Limousines').replace(/\s*[|—-]\s*Show Limousines.*/i, '').trim();
              fromEl.value = label + ' (' + window.location.pathname + ')';
            }

            form.addEventListener('submit', function (e) {
              e.preventDefault();
              // Native required-field validation first.
              if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;
              // Honeypot: if a bot ticks the hidden botcheck, silently pretend success.
              var bot = form.querySelector('input[name="botcheck"]');
              if (bot && bot.checked) { showThankYou(form, null); return; }

              var submitBtn = form.querySelector('button[type="submit"]');
              if (submitBtn) { submitBtn.disabled = true; submitBtn.dataset.originalText = submitBtn.innerHTML; submitBtn.textContent = 'Sending…'; }

              var data = {};
              new FormData(form).forEach(function (v, k) { data[k] = v; });

              // One hop: the server reserves a sequential ref, composes the email and sends it
              // with Resend. success:true = email accepted; the server rolls its own ref back
              // on a failed send. (rollback() below is only used by the commented Web3Forms
              // fallback relay — kept so that path can be restored.)
              function rollback() {
                // Fire-and-forget DECR so an unsent enquiry doesn't leave a gap in the numbering.
                // keepalive: true lets the request survive page unload if the user rage-closes the tab.
                try {
                  fetch('/api/enquiry/', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'rollback' }),
                    keepalive: true
                  });
                } catch (e) {}
              }
              function fail(msg, doRollback) {
                if (doRollback) rollback();
                showError(form, msg);
                if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = submitBtn.dataset.originalText || 'Send Message'; }
              }

              fetch('/api/enquiry/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify(data)
              }).then(function (r) {
                return r.json().then(function (j) { return { ok: r.ok, body: j }; })
                  .catch(function () { return { ok: r.ok, body: { success: r.ok } }; });
              }).then(function (res) {
                if (!res.ok || !res.body || !res.body.success) {
                  // Server already rolled back any ref it reserved → nothing to roll back here.
                  fail((res.body && res.body.message) || 'Something went wrong — please try again or call us on 0422 023 413.', false);
                  return;
                }
                showThankYou(form, res.body);

                /* ---- Web3Forms fallback relay (UNUSED since the Resend switch) ----
                   Restore together with the commented payload block in api/enquiry.js:
                   swap the two lines above for this browser-side relay.

                if (!res.body.submit_to) {
                  fail((res.body && res.body.message) || 'Something went wrong — please try again or call us on 0422 023 413.', false);
                  return;
                }
                var st = res.body.submit_to;
                return fetch(st.url, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                  body: JSON.stringify(st.payload)
                }).then(function (r2) {
                  return r2.json().then(function (j2) { return { ok: r2.ok, body: j2 }; })
                    .catch(function () { return { ok: r2.ok, body: { success: r2.ok } }; });
                }).then(function (r2) {
                  if (r2.ok && r2.body && r2.body.success) {
                    showThankYou(form, res.body);
                  } else {
                    fail((r2.body && r2.body.message) || 'Email delivery failed — please try again or call us on 0422 023 413.', true);
                  }
                }).catch(function () {
                  fail('Email delivery failed — please try again or call us on 0422 023 413.', true);
                });
                ------------------------------------------------------------------ */
              }).catch(function () {
                fail('Network error — please try again or call us on 0422 023 413.', false);
              });
            });
          }

          function showError(form, message) {
            var existing = form.querySelector('.quote-form__error');
            if (existing) existing.remove();
            var box = document.createElement('div');
            box.className = 'quote-form__error';
            box.setAttribute('role', 'alert');
            box.textContent = message;
            form.insertBefore(box, form.firstChild);
          }

          function showThankYou(oldForm, res) {
            // Push /thank-you/ into the URL bar so Google Ads (and any GTM
            // History Change trigger) can attribute the conversion. Doesn't
            // navigate — the inline thank-you card + fresh form stay put.
            try {
              if (window.history && typeof window.history.pushState === 'function'
                  && window.location.pathname !== '/thank-you/') {
                window.history.pushState({ slThanks: true, ref: (res && res.ref) || null }, '', '/thank-you/');
                // Nudge analytics: if GTM/dataLayer is installed later, this virtual page-view will fire.
                if (window.dataLayer && typeof window.dataLayer.push === 'function') {
                  window.dataLayer.push({ event: 'enquiry_success', ref: (res && res.ref) || null, virtualPath: '/thank-you/' });
                }
              }
            } catch (e) {}

            var refText = (res && res.ref) ? (' Your reference is #' + res.ref + '.') : '';
            var card = document.createElement('div');
            card.className = 'quote-thankyou reveal is-in';
            card.setAttribute('role', 'status');
            card.innerHTML =
              '<div class="quote-thankyou__badge" aria-hidden="true">'
              + '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>'
              + '</div>'
              + '<h3 class="quote-thankyou__title">Thanks — we’ve got your enquiry.</h3>'
              + '<p class="quote-thankyou__body">A member of our team will be in touch shortly.'
              + refText
              + ' For anything urgent, call us direct on <a href="tel:0422023413">0422 023 413</a>.</p>'
              + '<p class="quote-thankyou__hint">Need to send another enquiry, or missed something? Use the form below.</p>';

            var freshForm = oldForm.cloneNode(true);
            freshForm.dataset.wired = '';
            freshForm.reset();
            var freshBtn = freshForm.querySelector('button[type="submit"]');
            if (freshBtn) { freshBtn.disabled = false; freshBtn.innerHTML = freshBtn.dataset.originalText || freshBtn.innerHTML; }
            freshForm.querySelectorAll('select[data-times-populated]').forEach(function (s) {
              while (s.firstChild) s.removeChild(s.firstChild);
              s.dataset.timesPopulated = '';
            });
            freshForm.querySelectorAll('.quote-form__error').forEach(function (n) { n.remove(); });

            // Second-submit hygiene: drop any prior thank-you card so we don't stack them.
            document.querySelectorAll('.quote-thankyou').forEach(function (n) { n.remove(); });

            oldForm.replaceWith(card);
            card.insertAdjacentElement('afterend', freshForm);
            wireForm(freshForm);

            try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
          }

          wireForm(document.getElementById('quoteForm'));
        })();

        // -------- Date fields: open the calendar from anywhere in the field --------
        /* Desktop Chrome/Edge/Safari only open a type="date" picker when the tiny
           calendar glyph is clicked — clicking the text just focuses it, so people
           end up typing the date by hand. showPicker() lets us open it from a click
           (or a keyboard tab) anywhere in the field. Notes:
           - Delegated on document, so it also covers the fresh form cloned in after
             a successful submit, and any date field added to a page later.
           - Desktop only (hover + fine pointer): phones and tablets already open
             their native picker on tap, so their behaviour is left untouched.
           - Guarded on every side — no showPicker() (older Firefox/Safari), no
             transient activation (keyboard tab), disabled field: the native glyph
             still works and nothing throws. */
        (function initDatePickers() {
          var lastEl = null, lastAt = 0;
          /* Event dates can't be in the past: min = today (the visitor's local date, not UTC,
             so early-morning Sydney visitors aren't offered yesterday). Set on load, and again
             whenever a date field is focused/clicked so a tab left open past midnight, or the
             fresh form cloned in after a submit, never carries a stale minimum. */
          function todayISO() {
            var d = new Date();
            var p = function (n) { return (n < 10 ? '0' : '') + n; };
            return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
          }
          function setMin(el) { if (el) el.min = todayISO(); }
          document.querySelectorAll('input[type="date"]').forEach(setMin);
          function now() {
            return (window.performance && performance.now) ? performance.now() : new Date().getTime();
          }
          function isDesktop() {
            try { return window.matchMedia('(hover: hover) and (pointer: fine)').matches; }
            catch (e) { return false; }
          }
          function openPicker(el) {
            if (!el || el.disabled || el.readOnly) return;
            if (typeof el.showPicker !== 'function') return;
            if (!isDesktop()) return;
            // focusin and click both fire on the same tap — only open once.
            var t = now();
            if (el === lastEl && t - lastAt < 250) return;
            lastEl = el; lastAt = t;
            try { el.showPicker(); } catch (e) { /* no user activation, or unsupported */ }
          }
          function dateField(e) {
            var t = e.target;
            if (!t || !t.closest) return null;
            return t.closest('input[type="date"]');
          }
          document.addEventListener('click', function (e) { var el = dateField(e); setMin(el); openPicker(el); });
          document.addEventListener('focusin', function (e) { var el = dateField(e); setMin(el); openPicker(el); });
        })();

        // -------- Navigation --------
        (function initNav() {
          var navWrap = document.getElementById('navWrap');
          var burger = document.getElementById('navBurger');
          var mobile = document.getElementById('navMobile');
          if (!navWrap) return;

          setTimeout(function () { navWrap.classList.add('is-loaded'); }, 300);

          var lastY = window.scrollY;
          var ticking = false;
          function onScroll() {
            var y = window.scrollY;
            // Keep the nav pinned and always visible while scrolling for easy access
            navWrap.classList.remove('is-hidden');
            lastY = y;
            ticking = false;
          }
          window.addEventListener('scroll', function () {
            if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
          }, { passive: true });

          if (burger && mobile) {
            function close() {
              burger.classList.remove('is-open');
              mobile.classList.remove('is-open');
              mobile.setAttribute('aria-hidden', 'true');
              burger.setAttribute('aria-expanded', 'false');
              burger.setAttribute('aria-label', 'Open menu');
              document.body.style.overflow = '';
            }
            burger.addEventListener('click', function () {
              var open = !burger.classList.contains('is-open');
              if (open) {
                burger.classList.add('is-open');
                mobile.classList.add('is-open');
                mobile.setAttribute('aria-hidden', 'false');
                burger.setAttribute('aria-expanded', 'true');
                burger.setAttribute('aria-label', 'Close menu');
                document.body.style.overflow = 'hidden';
              } else { close(); }
            });
            mobile.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', close); });
          }

          // -------- Mobile submenu groups (progressive enhancement) --------
          if (mobile) {
            mobile.querySelectorAll('.nav-mobile__group').forEach(function (group) {
              var caret = group.querySelector('.nav-mobile__caret');
              if (!caret) return;
              group.classList.add('js-ready');
              caret.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                var open = group.classList.toggle('is-open');
                caret.setAttribute('aria-expanded', open ? 'true' : 'false');
              });
            });
          }
        })();
      });
    })();
  