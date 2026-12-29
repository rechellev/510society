/* 510 Society · site script
   Everything here is an enhancement: dates, prices, venues and ticket links are already in the HTML. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const motionOff = () => mqReduce.matches || root.classList.contains('motion-off');
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (d, o) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', ...o }).format(new Date(d));
  const base = (($('link[rel=stylesheet][href$="site.css"]') || {}).getAttribute?.('href') || 'site.css').replace('site.css', '');

  /* ---------- header + mobile menu ---------- */
  const nav = $('.nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', scrollY > 40);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });
  const burger = $('.burger'), links = $('#nav-links');
  if (burger && links) {
    const set = (open, focusBack) => {
      burger.setAttribute('aria-expanded', String(open)); links.classList.toggle('open', open);
      if (!open && focusBack) burger.focus();
    };
    burger.addEventListener('click', () => set(burger.getAttribute('aria-expanded') !== 'true'));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') set(false, true); });
    document.addEventListener('click', (e) => { if (burger.getAttribute('aria-expanded') === 'true' && !nav.contains(e.target)) set(false); });
    links.addEventListener('focusout', (e) => { if (burger.getAttribute('aria-expanded') === 'true' && !nav.contains(e.relatedTarget) && e.relatedTarget) set(false); });
  }

  /* ---------- keep focused controls clear of the sticky header and ticket bar ---------- */
  const obscurers = () => [$('.site-header .nav'), $('[data-ticket-bar]:not([hidden])')].filter(Boolean);
  document.addEventListener('focusin', (e) => {
    const el = e.target; if (!el.getBoundingClientRect || el === document.body || el.closest('.nav,[data-ticket-bar],dialog')) return;
    /* keyboard focus only: a mouse click (Safari focuses the nearest container) must never move the page */
    try { if (!el.matches(':focus-visible')) return; } catch {}
    if (el.getAttribute('tabindex') === '-1' || el.getBoundingClientRect().height > innerHeight * 0.6) return;
    requestAnimationFrame(() => {
      let r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) { el.scrollIntoView({ block: 'center' }); r = el.getBoundingClientRect(); }
      for (const o of obscurers()) {
        const b = o.getBoundingClientRect(); if (!b.height) continue;
        if (b.top < innerHeight / 2 && r.top < b.bottom + 8) scrollBy({ top: r.top - b.bottom - 16, behavior: 'instant' });
        else if (b.top >= innerHeight / 2 && r.bottom > b.top - 8) scrollBy({ top: r.bottom - b.top + 16, behavior: 'instant' });
      }
    });
  });

  /* ---------- reveal on scroll (content is visible without JS; CSS fails safe after 2.5s) ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 }) : null;
  const observe = () => $$('.reveal:not(.in)').forEach((el) => (io && !motionOff() ? io.observe(el) : el.classList.add('in')));
  observe();
  // Anything a keyboard user tabs into shows at once, without waiting for the scroll animation.
  document.addEventListener('focusin', (e) => { const r = e.target.closest?.('.reveal:not(.in)'); if (r) { r.classList.add('in', 'no-anim'); } });

  /* ---------- pause all motion (WCAG 2.2.2), remembered per browser ---------- */
  const timers = new Set();
  const applyMotion = () => {
    const off = root.classList.contains('motion-off');
    $$('[data-motion-toggle]').forEach((b) => { b.setAttribute('aria-pressed', String(off)); b.textContent = off ? 'Play animations' : 'Pause animations'; });
    timers.forEach((t) => t.sync());
    if (off) $$('.reveal').forEach((el) => el.classList.add('in'));
  };
  $$('[data-motion-toggle]').forEach((b) => b.addEventListener('click', () => { const off = !root.classList.contains('motion-off'); root.classList.toggle('motion-off', off); store.set('510-motion', off ? 'off' : 'on'); applyMotion(); }));
  mqReduce.addEventListener?.('change', applyMotion);
  // A repeating timer that stops when motion is off or the user is interacting with its region.
  const ticker = (fn, ms, region) => {
    let id = null, hold = false;
    const t = { sync() { const run = !motionOff() && !hold && !t.paused; if (run && !id) id = setInterval(fn, ms); if (!run && id) { clearInterval(id); id = null; } }, paused: false };
    if (region) { region.addEventListener('mouseenter', () => { hold = true; t.sync(); }); region.addEventListener('mouseleave', () => { hold = false; t.sync(); }); region.addEventListener('focusin', () => { hold = true; t.sync(); }); region.addEventListener('focusout', () => { hold = false; t.sync(); }); }
    timers.add(t); t.sync(); return t;
  };

  /* ---------- Events submenu (upcoming event pages) ---------- */
  $$('.has-sub').forEach((li) => {
    const btn = $('.nav-sub-toggle', li), menu = $('.nav-sub', li);
    if (!btn || !menu) return;
    const set = (open, back) => { btn.setAttribute('aria-expanded', String(open)); menu.hidden = !open; if (!open && back) btn.focus(); };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    li.addEventListener('keydown', (e) => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { e.stopPropagation(); set(false, true); } });
    li.addEventListener('focusout', (e) => { if (!li.contains(e.relatedTarget)) set(false); });
    const fine = matchMedia('(hover: hover) and (min-width: 901px)');
    li.addEventListener('mouseenter', () => { if (fine.matches) set(true); });
    li.addEventListener('mouseleave', () => { if (fine.matches) set(false); });
    document.addEventListener('click', (e) => { if (!li.contains(e.target)) set(false); });
  });

  /* ---------- hero slideshow with controls ---------- */
  $$('.hero, .c-hero').forEach((hero) => {
    const slides = $$('.hero-slides .slide', hero), dots = $$('.slide-dots i', hero);
    if (slides.length < 2) { $('.slide-ctrl', hero)?.remove(); return; }
    let i = 0;
    const copies = $$('[data-copy]', hero);
    const go = (n) => { slides[i].classList.remove('on'); dots[i]?.classList.remove('on'); i = (n + slides.length) % slides.length; slides[i].classList.add('on'); dots[i]?.classList.add('on'); if (copies.length > 1) copies.forEach((c, k) => c.classList.toggle('is-on', k === i % copies.length)); };
    const t = ticker(() => go(i + 1), 5500);
    const tog = $('[data-slide-toggle]', hero);
    const label = () => { if (!tog) return; const paused = t.paused || motionOff(); tog.setAttribute('aria-pressed', String(paused)); $('.sc-lab', tog).textContent = paused ? 'Play slideshow' : 'Pause slideshow'; $('.sc-ic', tog).textContent = paused ? '▶' : '❚❚'; };
    tog?.addEventListener('click', () => { if (motionOff() && root.classList.contains('motion-off')) { root.classList.remove('motion-off'); store.set('510-motion', 'on'); t.paused = false; applyMotion(); } else { t.paused = !t.paused; } t.sync(); label(); });
    $('[data-slide-prev]', hero)?.addEventListener('click', () => go(i - 1));
    $('[data-slide-next]', hero)?.addEventListener('click', () => go(i + 1));
    const sync = t.sync; t.sync = () => { sync(); label(); }; label();
  });

  /* badge balls cycle */
  $$('.core-balls').forEach((c) => { const im = $$('img', c); let i = 0; ticker(() => { im[i].classList.remove('on'); i = (i + 1) % im.length; im[i].classList.add('on'); }, 1800); });

  /* ---------- upcoming listings: drop editions that ended since the last build ---------- */
  const now = Date.now();
  $$('[data-end]').forEach((el) => { if (new Date(el.dataset.end).getTime() < now) el.remove(); });
  const nextSlot = $('[data-next-slot]'), rest = $('[data-rest]');
  if (nextSlot && !nextSlot.children.length && rest && rest.firstElementChild) nextSlot.append(rest.firstElementChild);

  /* ---------- event filters (Events page) ---------- */
  const filters = $('[data-filters]'), grid = $('[data-events-grid]');
  if (filters && grid) filters.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', filters).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    let n = 0; $$('.ev-card', grid).forEach((c) => { const show = b.dataset.f === 'all' || c.dataset.cat === b.dataset.f; c.hidden = !show; if (show) n++; });
    const st = $('[data-filter-status]'); if (st) st.textContent = `${n} ${n === 1 ? 'event' : 'events'} shown`;
  });
  else if (filters) filters.hidden = true;

  /* ---------- photo album dialog (events albums + recap albums) ---------- */
  const altMap = (() => { try { return JSON.parse($('#photo-alt')?.textContent || '{}'); } catch (e) { return {}; } })();
  let dlg = null, list = [], k = 0, opener = null;
  const ensureDialog = () => {
    if (dlg) return dlg;
    dlg = document.createElement('dialog'); dlg.className = 'lb'; dlg.setAttribute('aria-labelledby', 'lb-title');
    dlg.innerHTML = `<div class="lb-top"><div><p class="lb-when"></p><h2 id="lb-title"></h2></div><div class="lb-acts"><a class="btn btn-blue lb-ev" href="#">Event page</a><button type="button" class="lb-x"><span aria-hidden="true">×</span><span class="sr-only">Close album</span></button></div></div>
      <div class="lb-main"><button type="button" class="lb-nav lb-prev"><span aria-hidden="true">←</span><span class="sr-only">Previous photo</span></button><figure><img alt=""><figcaption class="lb-cap" aria-live="polite"></figcaption></figure><button type="button" class="lb-nav lb-next"><span aria-hidden="true">→</span><span class="sr-only">Next photo</span></button></div>
      <ul class="lb-strip" aria-label="All photos"></ul>`;
    document.body.appendChild(dlg);
    $('.lb-x', dlg).addEventListener('click', () => dlg.close());
    $('.lb-prev', dlg).addEventListener('click', () => show(k - 1));
    $('.lb-next', dlg).addEventListener('click', () => show(k + 1));
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' && !e.target.closest('a')) { show(k + 1); e.preventDefault(); } if (e.key === 'ArrowLeft') { show(k - 1); e.preventDefault(); } });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { document.body.classList.remove('lb-open'); opener?.focus(); });
    return dlg;
  };
  const show = (n) => {
    k = (n + list.length) % list.length; const p = list[k];
    const img = $('.lb-main img', dlg); img.src = p.src; img.alt = p.alt || '';
    $('.lb-cap', dlg).textContent = `Photo ${k + 1} of ${list.length}${p.alt ? ': ' + p.alt : ''}`;
    $$('.lb-strip button', dlg).forEach((t, i) => t.setAttribute('aria-current', i === k ? 'true' : 'false'));
    $$('.lb-strip li', dlg)[k]?.scrollIntoView({ inline: 'center', block: 'nearest' });
    $$('.lb-nav', dlg).forEach((b) => (b.hidden = list.length < 2));
  };
  const openAlbum = (title, when, photos, href, start, from) => {
    ensureDialog(); list = photos; opener = from;
    $('#lb-title', dlg).textContent = title; $('.lb-when', dlg).textContent = when || '';
    const ev = $('.lb-ev', dlg); ev.hidden = !href; if (href) ev.href = href;
    $('.lb-strip', dlg).innerHTML = photos.map((p, i) => `<li><button type="button" aria-label="Show photo ${i + 1}${p.alt ? ': ' + esc(p.alt) : ''}"><img src="${esc(p.src)}" alt=""></button></li>`).join('');
    $$('.lb-strip button', dlg).forEach((b, i) => b.addEventListener('click', () => show(i)));
    document.body.classList.add('lb-open'); dlg.showModal(); show(start || 0); $('.lb-x', dlg).focus();
  };
  { const want = new URLSearchParams(location.search).get('album'); if (want) { const [t, w] = want.split('|'); const btn = $$('button.alb').find((x) => x.dataset.title === t && (!w || (x.dataset.when || '').startsWith(w.split(' ')[0]))) || $$('button.alb').find((x) => x.dataset.title === t); if (btn) setTimeout(() => btn.click(), 400); } }
  $$('button.alb').forEach((a) => a.addEventListener('click', () => {
    const photos = a.dataset.photos.split('|').map((src) => ({ src, alt: altMap[src] || '' }));
    openAlbum(a.dataset.title, a.dataset.when, photos, a.dataset.page || '', 0, a);
  }));
  $$('[data-album]').forEach((b) => b.addEventListener('click', () => {
    let data = {}; try { data = JSON.parse($('#album-' + b.dataset.album).textContent); } catch (e) {}
    openAlbum(data.title || 'Photo album', '', data.photos || [], '', Number(b.dataset.index) || 0, b);
  }));

  /* ---------- sideways rails: flyers (auto-glide) and timeline ---------- */
  $$('.spx-rail').forEach((r) => {
    const items = [...r.children];
    items.forEach((n) => { const c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; $$('a,button', c).forEach((x) => (x.tabIndex = -1)); r.appendChild(c); });
    r.setAttribute('role', 'region'); r.setAttribute('aria-label', r.getAttribute('aria-label') || 'Past event flyers');
    let pos = 0;
    const t = ticker(() => { pos += 1; if (pos >= r.scrollWidth / 2) pos = 0; r.scrollLeft = pos; }, 24, r);
    r.addEventListener('scroll', () => { if (Math.abs(r.scrollLeft - pos) > 3) pos = r.scrollLeft; }, { passive: true });
    const ctl = document.createElement('button'); ctl.type = 'button'; ctl.className = 'rail-toggle'; r.before(ctl);
    const lab = () => { ctl.setAttribute('aria-pressed', String(t.paused || motionOff())); ctl.textContent = t.paused || motionOff() ? 'Play flyer scroll' : 'Pause flyer scroll'; };
    ctl.addEventListener('click', () => { t.paused = !t.paused; t.sync(); lab(); });
    const s = t.sync; t.sync = () => { s(); lab(); }; lab();
  });
  /* ---------- Get on the list: a different real event photo on every visit ---------- */
  {
    const POOL = ['ty-five-laugh.jpg', 'g-hugs.jpg', 'g-trap-grp.jpg', 'pk-crowd.jpg', 'g-ttt-court.jpg', 'g-canvas-toast.jpg', 'g-henny-bar.jpg', 'pickle-pals.jpg', 'g-tt-lineup.jpg', 'pp-balloons.jpg', 'g-potc-a.jpg', 'pk2-crowd.jpg', 'g-bcc-balloons.jpg', 'g-potc-b.jpg'];
    const me = document.querySelector('script[src*="site.js"]'); const base = me ? me.getAttribute('src').replace(/site\.js.*$/, '') : '';
    $$('#list > .bg, .e-list > .bg').forEach((bg) => { const pick = POOL[Math.floor(Math.random() * POOL.length)]; bg.style.backgroundImage = `url('${base}${pick}')`; bg.style.backgroundPosition = '50% 45%'; });
  }
  /* ---------- hero slideshow: dots live inside the control pill ---------- */
  $$('.slide-ctrl').forEach((ctrl) => {
    const hero = ctrl.closest('.hero, .c-hero'); const dots = hero && $('.slide-dots', hero);
    const tog = $('[data-slide-toggle]', ctrl);
    if (dots && tog && !ctrl.contains(dots)) { dots.setAttribute('aria-hidden', 'true'); ctrl.insertBefore(dots, tog); }
  });
  /* ---------- every control group reads the same: prev, dots, pause, next ---------- */
  $$('.c-rail-ctrl, .c-slides-ctrl, .slide-ctrl').forEach((g) => {
    const pick = (sel) => [...g.children].filter((c) => c.matches(sel));
    const prev = pick('[data-feature-prev],[data-rail-prev],[data-slide-prev],.prev');
    const dots = pick('.c-dots,.slide-dots,.c-fdot');
    const pause = pick('[data-feature-pause],[data-rail-pause],[data-slide-pause],[data-slide-toggle]');
    const next = pick('[data-feature-next],[data-rail-next],[data-slide-next],.next');
    [...prev, ...dots, ...pause, ...next].forEach((c) => g.appendChild(c));
  });
  /* ---------- soft reveals on the big photos (never on nav, tickets or forms) ---------- */
  if ('IntersectionObserver' in window && !motionOff()) {
    const pics = $$('.e-band img, .gal-sec img, .teaser img, .cs-img, .e-photos img, .c-past img, .founder img, .story img');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    pics.forEach((p) => { p.classList.add('rv-img'); io.observe(p); });
  }
  /* ---------- slow glide for photo rails (albums, timeline, event photos) ---------- */
  $$('.album-rail, .tlh-track, .evp [data-rail], .brick-rail, .ig-rail').forEach((r) => {
    if (r.dataset.glide) return; r.dataset.glide = '1';
    let pos = r.scrollLeft, wait = 0;
    r.classList.add('is-gliding');
    const t = ticker(() => {
      if (r.scrollWidth <= r.clientWidth + 4) return;
      if (wait > 0) { wait -= 1; return; }
      const end = r.scrollWidth - r.clientWidth;
      if (pos >= end - 1) { wait = 60; pos = 0; r.scrollTo({ left: 0, behavior: 'smooth' }); return; }
      pos = Math.min(end, pos + 0.6); r.scrollLeft = pos;
    }, 30, r);
    r.addEventListener('scroll', () => { if (Math.abs(r.scrollLeft - pos) > 3 && wait === 0) pos = r.scrollLeft; }, { passive: true });
    r.addEventListener('touchstart', () => { t.paused = true; t.sync(); setTimeout(() => { t.paused = false; t.sync(); }, 6000); }, { passive: true });
  });
  const tlh = $('.tlh');
  if (tlh) {
    const tr = $('.tlh-track', tlh), prev = $('.prev', tlh), next = $('.next', tlh);
    const tds = $$('.tlh-dot', tr); if (tds.length > 1) { const step = () => tr.style.setProperty('--tl-step', `${tds[1].getBoundingClientRect().left - tds[0].getBoundingClientRect().left}px`); step(); addEventListener('resize', step); }
    const step = () => (tr.firstElementChild?.getBoundingClientRect().width || 300) * 2;
    const upd = () => { const max = tr.scrollWidth - tr.clientWidth; prev.disabled = tr.scrollLeft < 5; next.disabled = tr.scrollLeft > max - 5; };
    prev.addEventListener('click', () => tr.scrollBy({ left: -step() })); next.addEventListener('click', () => tr.scrollBy({ left: step() }));
    tr.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  }

  /* ---------- ticket bar: shows once the hero tickets button is off screen ---------- */
  const bar = $('[data-ticket-bar]'), heroBtns = $('.evp-hero .hero-btns, .e-hero .c-actions');
  if (bar && heroBtns) {
    // Show the bar only once the hero's ticket button has scrolled above the viewport.
    let queued = false;
    const update = () => { queued = false; const show = heroBtns.getBoundingClientRect().bottom < 0; if (bar.hidden === show) { bar.hidden = !show; document.body.classList.toggle('has-bar', show); } };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update); update();
  }



  /* ---------- slides (manifesto + receipts) ---------- */
  $$('[data-slides]').forEach((box) => {
    const track = $('[data-slides-track]', box), slides = $$('.c-slide', track), dots = $$('[data-slide-to]', box);
    const prev = $('[data-slide-prev]', box), next = $('[data-slide-next]', box);
    const idx = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    const behavior = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
    const go = (i) => { i = Math.max(0, Math.min(slides.length - 1, i)); track.scrollTo({ left: i * track.clientWidth, behavior: behavior() }); };
    const sync = () => { const i = idx(); dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i))); prev.disabled = i === 0; next.disabled = i === slides.length - 1; slides.forEach((sl, k) => { sl.inert = k !== i; }); slides[i].dispatchEvent(new Event('slideshown')); };
    prev.addEventListener('click', () => go(idx() - 1)); next.addEventListener('click', () => go(idx() + 1));
    dots.forEach((d) => d.addEventListener('click', () => go(+d.dataset.slideTo)));
    track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(idx() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx() - 1); } });
    let t; track.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(sync, 80); }, { passive: true });
    addEventListener('resize', () => go(idx())); sync();
    // auto-advance, looping; pauses on hover or focus, with the pause button, or when motion is off
    const pb = $('[data-slide-pause]', box);
    const auto = ticker(() => go(idx() >= slides.length - 1 ? 0 : idx() + 1), 7000, box);
    const plabel = () => { if (!pb) return; const p = auto.paused || motionOff(); pb.setAttribute('aria-pressed', String(p)); $('.sp-lab', pb).textContent = p ? 'Play slides' : 'Pause slides'; $('.sp-ic', pb).textContent = p ? '▶' : '❚❚'; };
    pb?.addEventListener('click', () => { auto.paused = !auto.paused; auto.sync(); plabel(); });
    const s0 = auto.sync; auto.sync = () => { s0(); plabel(); }; plabel();
  });

  /* ---------- upcoming events: highlight one at a time, the highlighted card grows ---------- */
  $$('[data-feature]').forEach((rail) => {
    const sec = rail.closest('section'), cards = $$('.c-card', rail), list = $('.c-rail-list', rail);
    if (cards.length < 2) return;
    const pb = $('[data-feature-pause]', sec);
    let a = 0;
    const show = (i, user) => {
      a = (i + cards.length) % cards.length;
      cards.forEach((c, k) => c.classList.toggle('is-active', k === a));
      cards.forEach((c, k) => { c.inert = k !== a; c.setAttribute('aria-hidden', String(k !== a)); });
      const d = $$('[data-feature-dot]', sec); d.forEach((x, k) => x.setAttribute('aria-current', String(k === a)));
    };
    $('[data-feature-prev]', sec)?.addEventListener('click', () => show(a - 1, true));
    $('[data-feature-next]', sec)?.addEventListener('click', () => show(a + 1, true));
    $$('[data-feature-dot]', sec).forEach((x, k) => x.addEventListener('click', () => show(k, true)));
    show(0);
    const auto = ticker(() => show(a + 1), 6000, rail);
    const lab = () => { if (!pb) return; const p = auto.paused || motionOff(); pb.setAttribute('aria-pressed', String(p)); $('.fp-lab', pb).textContent = p ? 'Play event highlights' : 'Pause event highlights'; $('.fp-ic', pb).textContent = p ? '▶' : '❚❚'; };
    pb?.addEventListener('click', () => { auto.paused = !auto.paused; auto.sync(); lab(); });
    const s0 = auto.sync; auto.sync = () => { s0(); lab(); }; lab();
  });
  /* ---------- upcoming rail (horizontal scroll with buttons) ---------- */
  $$('[data-rail]:not([data-feature])').forEach((rail) => {
    const sec = rail.closest('section'), ctrl = sec && $('[data-rail-ctrl]', sec);
    if (!ctrl) return;
    const prev = $('[data-rail-prev]', ctrl), next = $('[data-rail-next]', ctrl);
    const step = () => { const c = $('.c-card:not(.is-next)', rail) || $('.c-card', rail); return c ? c.getBoundingClientRect().width + 24 : rail.clientWidth * 0.8; };
    const sync = () => { const over = rail.scrollWidth > rail.clientWidth + 4; ctrl.hidden = !over; prev.disabled = rail.scrollLeft < 4; next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4; };
    const go = (d) => rail.scrollBy({ left: d * step(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
    rail.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
    addEventListener('resize', sync); sync();
    // past events drift along on their own; hover, focus or the pause button stops them
    if (rail.hasAttribute('data-auto')) {
      const pb = $('[data-rail-pause]', ctrl);
      const auto = ticker(() => { if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4) rail.scrollTo({ left: 0, behavior: 'smooth' }); else go(1); }, 4500, sec);
      const lab = () => { if (!pb) return; const p = auto.paused || motionOff(); pb.setAttribute('aria-pressed', String(p)); $('.rp-lab', pb).textContent = p ? 'Play scrolling' : 'Pause scrolling'; $('.rp-ic', pb).textContent = p ? '▶' : '❚❚'; };
      pb?.addEventListener('click', () => { auto.paused = !auto.paused; auto.sync(); lab(); });
      const s0 = auto.sync; auto.sync = () => { s0(); lab(); }; lab();
    }
  });

  /* ---------- checkout embed (only where an event turns it on) ---------- */
  $$('[data-sp-embed]').forEach((box) => {
    const src = box.dataset.spEmbed; if (!/^https:\/\/(www\.)?sweatpals\.com\/static\/embed\//.test(src)) return;
    const s = document.createElement('script'); s.src = src; box.appendChild(s);
    // Name SweatPals' dialog, close button and frame for assistive tech.
    new MutationObserver(() => { $$('dialog[id^="sweatpals_event_page_dialog"]').forEach((d) => { d.setAttribute('aria-label', 'SweatPals checkout'); const x = $('button', d); if (x && !x.getAttribute('aria-label')) x.setAttribute('aria-label', 'Close checkout'); const f = $('iframe', d); if (f && !f.title) f.title = 'SweatPals checkout'; }); $$('iframe.sweatpals-events-container,iframe[id^="sweatpals_events_list"]').forEach((f) => { if (!f.title) f.title = 'SweatPals tickets'; }); }).observe(document.body, { childList: true, subtree: true });
  });

  /* ---------- forms: list signup + partner inquiry ---------- */
  const track = (name, title) => { try { window.goatcounter?.count?.({ path: name, title: title || name, event: true }); } catch (e) {} };
  const params = new URLSearchParams(location.search);
  $$('[data-inquiry]').forEach((a) => a.addEventListener('click', () => { const t = $('#pf-type'); if (t) { t.value = 'An investor'; } const tier = $('#pf-tier'); if (tier) tier.value = 'Investing in 510'; }));
  if (params.get('event')) { const sel = $('#pf-moment'); if (sel) { const v = params.get('event'); const o = new Option(v, v, true, true); sel.add(o, 1); } }
  const RULES = { email: (v) => (!v ? 'Enter your email address.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email address like name@example.com.'), name: (v) => (v ? '' : 'Enter your name.'), brand: (v) => (v ? '' : 'Enter your company or brand.'), type: (v) => (v ? '' : 'Choose who you are reaching out as.') };
  $$('[data-form]').forEach((form) => {
    const box = $('.form-errors', form), msg = $('.form-msg', form), btn = $('button[type=submit]', form);
    const fieldErr = (input, text) => { const p = $('#' + input.getAttribute('aria-describedby')?.split(' ').find((id) => id.endsWith('-err')), form); input.setAttribute('aria-invalid', text ? 'true' : 'false'); if (p) { p.textContent = text; p.hidden = !text; } };
    const check = (input) => { const rule = RULES[input.name]; if (!rule || (!input.required && !input.value)) return ''; const t = rule(input.value.trim()); fieldErr(input, t); return t; };
    // Clear an error as soon as it is fixed (on input, not on blur, so the submit button never jumps under the pointer).
    $$('[required]', form).forEach((i) => i.addEventListener(i.tagName === 'SELECT' ? 'change' : 'input', () => { if (i.getAttribute('aria-invalid') === 'true') check(i); }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form); if (fd.get('_honey')) return;
      const errs = $$('[required]', form).map((i) => [i, check(i)]).filter(([, t]) => t);
      if (errs.length) {
        box.innerHTML = `<h3>There ${errs.length === 1 ? 'is 1 problem' : `are ${errs.length} problems`} with this form</h3><ul>${errs.map(([i, t]) => `<li><a href="#${i.id}">${esc(t)}</a></li>`).join('')}</ul>`;
        box.hidden = false; box.focus(); msg.textContent = '';
        $$('a', box).forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); $(a.getAttribute('href'), form)?.focus(); }));
        return;
      }
      box.hidden = true; box.innerHTML = '';
      const data = {}; for (const [key, v] of fd.entries()) { if (key === '_honey') continue; data[key] = data[key] ? data[key] + ', ' + v : v; }
      data._replyto = data.email; data._template = 'table'; data._captcha = 'false'; data.page = location.pathname;
      btn.disabled = true; msg.className = 'form-msg'; msg.textContent = 'Sending…';
      try {
        const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 15000);
        const r = await fetch('https://formsubmit.co/ajax/' + form.dataset.to, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data), signal: ctl.signal }).finally(() => clearTimeout(tm));
        const j = await r.json().catch(() => ({}));
        if (!r.ok || String(j.success) === 'false') throw new Error(j.message || 'failed');
        form.reset(); $$('[aria-invalid]', form).forEach((i) => i.removeAttribute('aria-invalid'));
        msg.classList.add('ok');
        if (form.dataset.form === 'list') { msg.textContent = $('[name=waitlist]', form) ? 'You’re on the waitlist. We’ll email you the moment a spot opens.' : 'You’re on the list. Watch your inbox for the next drop.'; window.__510roll && window.__510roll(); }
        else { const base = (document.querySelector('link[href*="v3.css"]')?.getAttribute('href') || '').replace(/v3\.css.*$/, '');
          msg.innerHTML = 'Thank you. Your inquiry is in, and we’ll reply within a few days. While you wait, here’s our partner kit: <a class="c-link" href="' + base + '510-society-partner-one-pager.pdf" download>Download the one-pager (PDF)</a>.'; }
        track(form.dataset.form === 'list' ? 'list-signup' : 'partner-inquiry', form.dataset.form === 'list' ? 'Mailing list signup' : 'Partner inquiry sent');
      } catch (err) {
        console.warn('510 form:', err && err.message);
        // Plan B: a plain form post (works when a browser or blocker stops the background request)
        if (!form.dataset.retried) {
          form.dataset.retried = '1';
          const add = (n, v) => { let i = form.querySelector(`input[name="${n}"]`); if (!i) { i = document.createElement('input'); i.type = 'hidden'; i.name = n; form.appendChild(i); } i.value = v; };
          add('_captcha', 'false'); add('_template', 'table'); add('_next', location.href.split('#')[0].split('?')[0] + '?sent=' + form.dataset.form + '#' + (form.closest('section')?.id || ''));
          msg.textContent = 'Sending…'; HTMLFormElement.prototype.submit.call(form); return;
        }
        const body = Object.entries(data).filter(([key]) => !key.startsWith('_')).map(([key, v]) => key + ': ' + v).join('\n');
        msg.classList.add('err');
        msg.innerHTML = `That didn’t go through. <a href="mailto:${form.dataset.to}?subject=${encodeURIComponent(form.dataset.form === 'list' ? 'Add me to the 510 list' : 'Partner inquiry')}&body=${encodeURIComponent(body)}">Send it by email instead</a>.`;
      } finally { btn.disabled = false; }
    });
  });

  { const sent = params.get('sent'); const f = sent && $(`[data-form="${sent}"]`); if (f) { const m = $('.form-msg', f); m.className = 'form-msg ok'; m.textContent = sent === 'list' ? 'You’re on the list. Watch your inbox for the next drop.' : 'Thank you. Your inquiry is in, and we’ll reply within a few days.'; history.replaceState(null, '', location.pathname + location.hash); } }

  /* ---------- outbound click analytics (cookie-free) ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]'); if (!a) return;
    const h = a.href, page = (location.pathname.split('/').filter(Boolean).pop() || 'index').replace('.html', '');
    if (/sweatpals\.com\/.+\/checkout/.test(h)) track('click-checkout', 'Checkout click from ' + page);
    else if (/sweatpals\.com/.test(h)) track('click-sweatpals', 'SweatPals click from ' + page);
    else if (/one-pager/.test(h)) track('open-one-pager', 'One-pager from ' + page);
  });

  /* ---------- Partner page: live numbers + recent activations from events.json ---------- */
  if ($('[data-live-stats],[data-live-acts]')) {
    fetch(base + 'events.json', { cache: 'no-store' }).then((r) => r.json()).then((d) => {
      const st = d.stats || {};
      $$('[data-live-stats] [data-k]').forEach((b) => { const v = st[b.dataset.k]; if (v != null) b.textContent = Number(v).toLocaleString('en-US'); });
      const ag = $('[data-live-acts]');
      if (ag) {
        const evs = (d.past || []).filter((e) => (e.sponsors || []).length).slice(0, 6);
        ag.className = 'ev-acts';
        ag.innerHTML = evs.map((e) => `<article class="ea"><div class="ea-h">${e.image ? `<img src="${esc(base + e.image)}" alt="" loading="lazy">` : ''}<div><p class="ev">${fmt(e.start, { month: 'short', day: 'numeric', year: 'numeric' })}</p><h4><a href="${esc(base + e.page)}">${esc(e.title)}</a></h4><p class="n">${e.sponsors.length} partner${e.sponsors.length > 1 ? 's' : ''}</p></div></div><ul>${e.sponsors.slice(0, 6).map((s) => `<li><b>${esc(s.name)}</b>${s.what ? ` · ${esc(s.what)}` : ''}</li>`).join('')}${e.sponsors.length > 6 ? `<li class="more">+ ${e.sponsors.length - 6} more</li>` : ''}</ul></article>`).join('');
      }
    }).catch(() => {});
  }

  /* ---------- home receipts: count up once (static numbers without JS) ---------- */
  const rc = $('[data-live-receipts]');
  if (rc && !motionOff()) {
    const ticks = $$('.tick', rc);
    let done = false;
    const run = () => { if (done) return; done = true; ticks.forEach((el) => { const final = el.textContent, to = +el.dataset.to, t0 = performance.now(); el.setAttribute('aria-hidden', 'true'); const sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = final; el.after(sr); const f = (t) => { const p = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString('en-US') + (el.dataset.suf || '') + (el.dataset.plus || ''); if (p < 1) requestAnimationFrame(f); else el.textContent = final; }; requestAnimationFrame(f); }); };
    const slide = rc.closest('.c-slide');
    if (slide) slide.addEventListener('slideshown', run, { once: true });
    else { const o = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { o.disconnect(); run(); } }, { threshold: 0.4 }); o.observe(rc); }
  }

  /* manifesto: each line runs edge to edge */
  const mf = $('.mf-vis');
  if (mf) {
    const lines = $$('.mfl', mf);
    const fit = () => { mf.style.removeProperty('font-size'); lines.forEach((l) => (l.style.fontSize = '')); const W = mf.clientWidth * 0.985, base0 = parseFloat(getComputedStyle(mf).fontSize), widest = Math.max(...lines.map((l) => l.getBoundingClientRect().width)); if (!widest) return; mf.style.setProperty('font-size', Math.min(base0 * W / widest, 220) + 'px'); };
    addEventListener('resize', fit); document.fonts?.ready.then(fit); fit();
  }


  /* signature events: on phones each card opens and closes like the desktop accordion */
  const fx = $('.fx');
  if (fx) {
    const cards = $$('.fxp', fx);
    cards.forEach((c, i) => {
      const name = $('h3', c)?.textContent.trim() || 'event';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-toggle'; b.setAttribute('aria-expanded', 'false');
      b.innerHTML = `<span class="sr-only">${esc(name)} details</span>`;
      c.prepend(b); c.removeAttribute('tabindex');
      b.addEventListener('click', () => { const open = !c.classList.contains('open'); cards.forEach((x) => { x.classList.remove('open'); $('.fx-toggle', x).setAttribute('aria-expanded', 'false'); }); if (open) { c.classList.add('open'); b.setAttribute('aria-expanded', 'true'); } });
    });
    const mqFx = matchMedia('(max-width:760px)');
    const syncFx = () => cards.forEach((c) => { $('.fx-toggle', c).hidden = !mqFx.matches; if (!mqFx.matches) c.setAttribute('tabindex', '0'); else c.removeAttribute('tabindex'); });
    mqFx.addEventListener?.('change', syncFx); syncFx();
    if (mqFx.matches && cards[0]) $('.fx-toggle', cards[0]).click();
  }

  const yr = $('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();
  applyMotion();
})();

/* count-up on partner stats (respects reduced motion) */
(() => {
  if (!document.querySelector('.hero-stats, .invest-facts')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const els = [...document.querySelectorAll('.hero-stats b, .invest-facts b')];
  const run = (el) => {
    const final = el.textContent.trim(); const n = parseInt(final.replace(/,/g, ''), 10);
    if (!n || el.dataset.counted) return; el.dataset.counted = '1';
    const t0 = performance.now(), dur = 1400;
    const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = p < 1 ? Math.round(n * e).toLocaleString('en-US') : el.textContent.replace(/^[\d,]+$/, '') || final;
      if (p >= 1) el.textContent = final; else requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); setTimeout(() => run(en.target), 250); } }), { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
})();

/* audience: numbers count in, bars grow, ring fills (respects reduced motion) */
(() => {
  const sec = document.querySelector('#audience');
  if (!sec || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const nums = [...sec.querySelectorAll('b')].filter((b) => /^\s*[\d.,]+\s*[%KM+]*\s*$/.test(b.textContent));
  const parse = (s) => { const m = s.trim().match(/^([\d.,]+)(.*)$/); return { n: parseFloat(m[1].replace(/,/g, '')), dec: (m[1].split('.')[1] || '').length, comma: m[1].includes(','), suf: m[2] }; };
  const fmt = (v, p) => { const s = v.toFixed(p.dec); return (p.comma ? Number(s).toLocaleString('en-US', { minimumFractionDigits: p.dec }) : s) + p.suf; };
  nums.forEach((b) => { b.dataset.final = b.textContent; });
  const bars = [...sec.querySelectorAll('i[style*="--w"]')];
  const ring = sec.querySelector('.aw-ring');
  sec.classList.add('aud-pre');
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    if (!en.isIntersecting) return; io.unobserve(en.target);
    sec.classList.remove('aud-pre'); sec.classList.add('aud-in');
    const t0 = performance.now(), dur = 1500;
    const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      nums.forEach((b) => { const q = parse(b.dataset.final); b.textContent = p < 1 ? fmt(q.n * e, q) : b.dataset.final; });
      if (ring) ring.style.setProperty('--pp', (parseFloat(ring.style.getPropertyValue('--p')) * e).toFixed(1));
      if (p < 1) requestAnimationFrame(step); else if (ring) ring.style.removeProperty('--pp'); };
    requestAnimationFrame(step);
  }), { threshold: 0.25 });
  io.observe(sec);
})();

/* Who it fits: category tabs open an activation idea */
(() => {
  const list = document.querySelector('.fit-tabs'); if (!list) return;
  const tabs = [...list.querySelectorAll('[role=tab]')];
  const pick = (t, focus) => { tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; }); if (focus) t.focus(); };
  tabs.forEach((t, i) => { t.addEventListener('click', () => pick(t)); t.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); pick(tabs[(i + k + tabs.length) % tabs.length], true); } if (e.key === 'Home') pick(tabs[0], true); if (e.key === 'End') pick(tabs[tabs.length - 1], true); }); });
})();

/* event pages: logomania only between Know Before You Go and On the Gram, fading in and out */
(() => {
  const b = document.body; if (!b.classList.contains('evp')) return;
  const a = document.getElementById('faq'), z = document.querySelector('.e-ig') || document.querySelector('.e-duo');
  if (!a || !z) return;
  const set = () => { const y = window.scrollY; const t = a.getBoundingClientRect().top + y; const e = z.getBoundingClientRect().bottom + y;
    b.style.setProperty('--lm-a', Math.round(t) + 'px'); b.style.setProperty('--lm-b', Math.round(e) + 'px'); };
  set(); addEventListener('load', set); addEventListener('resize', set);
  if ('ResizeObserver' in window) new ResizeObserver(set).observe(b);
})();

/* countdown to the featured event */
(() => {
  const els = document.querySelectorAll('[data-countdown]'); if (!els.length) return;
  const draw = () => els.forEach((el) => {
    const ms = new Date(el.dataset.countdown).getTime() - Date.now();
    if (ms <= 0) { el.hidden = true; return; }
    const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24;
    const pre = el.dataset.prefix || 'Starts'; el.textContent = d > 1 ? `${pre} in ${d} days` : d === 1 ? `${pre} tomorrow` : h > 0 ? `${pre} in ${h} hour${h === 1 ? '' : 's'}` : (el.dataset.prefix ? 'On sale soon' : 'Starting soon');
    el.hidden = false;
  });
  draw(); setInterval(draw, 60000);
})();

/* share with a friend: native share sheet on phones, copy link elsewhere */
(() => {
  document.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', async () => {
    const url = location.href.split('#')[0];
    if (navigator.share) { try { await navigator.share({ title: b.dataset.title, text: b.dataset.text, url }); } catch {} return; }
    try { await navigator.clipboard.writeText(url); const t = b.textContent; b.textContent = 'Link copied'; setTimeout(() => { b.textContent = t; }, 2200); } catch { prompt('Copy this link', url); }
  }));
})();

/* signature moment: the 510 ball rolls across when someone joins the list */
window.__510roll = () => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const src = (document.querySelector('img[src*="b-tennis"]') || {}).src || 'b-tennis.png';
  const ball = document.createElement('img'); ball.src = src; ball.alt = ''; ball.setAttribute('aria-hidden', 'true'); ball.className = 'roll-ball';
  document.body.appendChild(ball); ball.addEventListener('animationend', () => ball.remove());
};

/* packages: "What's included" opens and closes on all three cards together, so they stay even */
(() => {
  const ds = [...document.querySelectorAll('details.t-more')]; if (ds.length < 2) return;
  let busy = false;
  ds.forEach((d) => d.addEventListener('toggle', () => { if (busy) return; busy = true; ds.forEach((o) => { if (o !== d) o.open = d.open; }); busy = false; }));
})();

/* waitlist: SweatPals' own waitlist form in a site-styled dialog (works in Safari too) */
(() => {
  const dlg = document.getElementById('waitlist'); if (!dlg || typeof dlg.showModal !== 'function') return;
  const frame = dlg.querySelector('iframe');
  const open = (e) => { e.preventDefault(); if (!frame.src) frame.src = frame.dataset.src; dlg.showModal(); };
  document.querySelectorAll('[data-waitlist]').forEach((a) => a.addEventListener('click', open));
  dlg.querySelector('[data-wl-close]')?.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
})();
