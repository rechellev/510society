// Accessibility test run for the 510 Society site.
//   1. Serve the repo:  python3 -m http.server 8510 --bind 127.0.0.1
//   2. Run:            node tests/a11y/run.mjs [baseUrl]
// Needs Playwright with Chrome and axe-core (npm i -D playwright axe-core).
// Writes tests/a11y/results.json; the human-readable report is docs/accessibility-report.md.
import { createRequire } from 'node:module';
import { writeFileSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const AXE = readFileSync(require.resolve(process.env.AXE || 'axe-core/axe.min.js'), 'utf8');
const BASE = process.argv[2] || 'http://127.0.0.1:8510/';
const UP = 'events/pilates-and-prosecco-january-2027/';
const PAST = 'events/pilates-and-prosecco-breast-cancer-celebration-october-2026/';
const MULTI = 'events/wellness-weekend-w-san-francisco-january-2027/';

const ROUTES = [
  ['Home', 'index.html'], ['Events', 'events.html'], ['About', 'about.html'], ['Partner with 510', 'partners.html'],
  ['One-pager (HTML)', 'one-pager.html'], ['Event page, upcoming (presale)', UP], ['Event page, upcoming (multi-day)', MULTI], ['Event page, past recap', PAST],
];

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined });
const results = { base: BASE, ran: new Date().toISOString(), axe: [], keyboard: [], reflow: [], zoom: [], motion: [], contrast: [], flows: [] };

const axe = async (page, label) => {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }, resultTypes: ['violations', 'incomplete'] })));
  const v = r.violations.map((x) => ({ id: x.id, impact: x.impact, help: x.help, tags: x.tags.filter((t) => /wcag|best/.test(t)), nodes: x.nodes.slice(0, 5).map((n) => n.target.join(' ')), count: x.nodes.length }));
  const inc = r.incomplete.map((x) => ({ id: x.id, help: x.help, count: x.nodes.length, nodes: x.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));
  results.axe.push({ label, url: page.url().replace(BASE, '/'), violations: v, incomplete: inc });
  console.log(`axe ${label}: ${v.length} violations${v.length ? ' (' + v.map((x) => x.id + '×' + x.count).join(', ') + ')' : ''}, ${inc.length} need review`);
  return v;
};
const open = async (path, opts = {}) => {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 860 }, reducedMotion: opts.reducedMotion || 'no-preference', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('  page error:', e.message));
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  return { page, ctx };
};

const ONLY = (process.env.ONLY || 'axe,states,keyboard,reflow,motion,contrast').split(',');
if (ONLY.includes('axe')) {
// ---------- 1. axe on every template, desktop and mobile ----------
for (const [label, path] of ROUTES) {
  for (const vp of [{ width: 1280, height: 860 }, { width: 390, height: 844 }]) {
    const { page, ctx } = await open(path, { viewport: vp });
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); });
    await page.waitForTimeout(300);
    await axe(page, `${label} @${vp.width}px`);
    await ctx.close();
  }
}

}
if (ONLY.includes('states')) {
// ---------- 2. interactive states ----------
{
  const { page, ctx } = await open('index.html', { viewport: { width: 390, height: 844 } });
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  const focusedIsBurger = await page.evaluate(() => document.activeElement.classList.contains('burger'));
  await page.keyboard.press('Enter');
  const expanded = await page.getAttribute('.burger', 'aria-expanded');
  const menuVisible = await page.isVisible('#nav-links a');
  await axe(page, 'State: mobile menu open');
  await page.keyboard.press('Escape');
  const closed = await page.getAttribute('.burger', 'aria-expanded');
  const backOnBurger = await page.evaluate(() => document.activeElement.classList.contains('burger'));
  results.flows.push({ flow: 'Mobile menu by keyboard (Home @390px)', pass: focusedIsBurger && expanded === 'true' && menuVisible && closed === 'false' && backOnBurger, detail: { focusedIsBurger, expanded, menuVisible, closedAfterEsc: closed, focusReturned: backOnBurger } });
  await ctx.close();
}
for (const [label, path, sel] of [['Events album', 'events.html', '.alb'], ['Recap album', PAST, '.photo-btn']]) {
  const { page, ctx } = await open(path);
  await page.focus(sel); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  const isOpen = await page.evaluate(() => !!document.querySelector('dialog.lb[open]'));
  const focusInside = await page.evaluate(() => !!document.activeElement.closest('dialog.lb'));
  const cap1 = await page.textContent('.lb-cap');
  await page.keyboard.press('ArrowRight'); const cap2 = await page.textContent('.lb-cap');
  const imgAlt = await page.getAttribute('.lb-main img', 'alt');
  // Tab cycles inside the modal
  // Native modal dialog: focus may go to the browser's own UI (document body) but never to the page behind.
  let escaped = false; for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement !== document.body && !document.activeElement.closest('dialog.lb'))) { escaped = true; break; } }
  await axe(page, `State: ${label} open`);
  await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  const closed = await page.evaluate(() => !document.querySelector('dialog.lb[open]'));
  const returned = await page.evaluate((s) => document.activeElement.matches(s), sel);
  results.flows.push({ flow: `${label}: open, arrow keys, Escape (${path})`, pass: isOpen && focusInside && cap1 !== cap2 && !!imgAlt && !escaped && closed && returned, detail: { isOpen, focusInside, captionChanged: cap1 !== cap2, imageAlt: imgAlt, focusTrapped: !escaped, closedOnEsc: closed, focusReturnedToOpener: returned } });
  await ctx.close();
}
{
  const { page, ctx } = await open('partners.html');
  await page.click('[data-form="partner"] button[type=submit]');
  await page.waitForTimeout(150);
  const summaryFocused = await page.evaluate(() => document.activeElement.classList.contains('form-errors'));
  const summary = await page.textContent('[data-form="partner"] .form-errors');
  const invalid = await page.$$eval('[data-form="partner"] [aria-invalid="true"]', (els) => els.map((e) => e.id));
  const described = await page.$$eval('[data-form="partner"] [aria-invalid="true"]', (els) => els.every((e) => { const id = e.getAttribute('aria-describedby'); const p = id && document.getElementById(id); return p && !p.hidden && p.textContent.trim(); }));
  await axe(page, 'State: partner inquiry form, invalid submit');
  await page.click('[data-form="partner"] .form-errors a');
  const linkMovesFocus = await page.evaluate(() => document.activeElement.id);
  results.flows.push({ flow: 'Partner inquiry: submit empty form', pass: summaryFocused && invalid.length === 4 && described, detail: { errorSummaryReceivesFocus: summaryFocused, summary: summary.trim().slice(0, 120), invalidFields: invalid, eachErrorTiedToField: described, summaryLinkFocuses: linkMovesFocus } });
  // success path with the network stubbed (no real email sent)
  await page.route('https://formsubmit.co/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":"true"}' }));
  await page.selectOption('#pf-type', 'A brand or sponsor'); await page.fill('#pf-name', 'Test Person'); await page.fill('#pf-org', 'Test Brand'); await page.fill('#pf-email', 'test@example.com');
  await page.click('[data-form="partner"] button[type=submit]'); await page.waitForTimeout(400);
  const ok = await page.evaluate(() => { const m = document.querySelector('[data-form="partner"] .form-msg'); return { role: m.getAttribute('role'), live: m.getAttribute('aria-live'), text: m.textContent }; });
  results.flows.push({ flow: 'Partner inquiry: successful send (network stubbed)', pass: ok.role === 'status' && /Thank you/.test(ok.text), detail: ok });
  await ctx.close();
}
{
  const { page, ctx } = await open('index.html');
  await page.route('https://formsubmit.co/**', (r) => r.fulfill({ status: 500, body: '{}' }));
  await page.fill('#list-email', 'not-an-email'); await page.click('[data-form="list"] button[type=submit]'); await page.waitForTimeout(100);
  const err = await page.textContent('#list-email-err');
  const focus = await page.evaluate(() => document.activeElement.className);
  await axe(page, 'State: mailing list form, invalid email');
  await page.fill('#list-email', 'guest@example.com'); await page.click('[data-form="list"] button[type=submit]'); await page.waitForTimeout(400);
  const fail = await page.textContent('[data-form="list"] .form-msg');
  results.flows.push({ flow: 'Mailing list: invalid email, then a failed send', pass: /email address like/.test(err) && /form-errors/.test(focus) && /email instead/.test(fail), detail: { fieldError: err, focus, failureMessage: fail.trim() } });
  await ctx.close();
}
{
  const { page, ctx } = await open('events.html');
  await page.click('[data-filters] [data-f="Culture"]'); await page.waitForTimeout(80);
  const status = await page.textContent('[data-filter-status]');
  const pressed = await page.getAttribute('[data-filters] [data-f="Culture"]', 'aria-pressed');
  results.flows.push({ flow: 'Events filter buttons', pass: pressed === 'true' && /shown/.test(status), detail: { pressed, announced: status } });
  await ctx.close();
}
{
  const { page, ctx } = await open(UP);
  const n = await page.$$eval('.faq summary, .e-faq summary', (s) => s.length);
  await page.focus('.faq summary, .e-faq summary'); await page.keyboard.press('Enter'); const o1 = await page.evaluate(() => document.querySelector('.faq details, .e-faq details').open);
  await page.keyboard.press(' '); const o2 = await page.evaluate(() => document.querySelector('.faq details, .e-faq details').open);
  await page.evaluate(() => scrollTo(0, 2000)); await page.waitForTimeout(250);
  const barShown = await page.evaluate(() => !document.querySelector('[data-ticket-bar]').hidden);
  results.flows.push({ flow: 'Event FAQ accordion (Enter and Space) + ticket bar', pass: n > 0 && o1 && !o2 && barShown, detail: { questions: n, openedWithEnter: o1, closedWithSpace: !o2, ticketBarAfterHero: barShown } });
  await axe(page, 'State: event page with ticket bar showing');
  await ctx.close();
}

}
if (ONLY.includes('keyboard')) {
// ---------- 3. keyboard-only walk: every stop visible, has a focus indicator, not covered ----------
for (const [label, path] of ROUTES) {
  for (const vp of [{ width: 1280, height: 860 }, { width: 390, height: 844 }]) {
    const { page, ctx } = await open(path, { viewport: vp });
    const stops = []; const problems = [];
    for (let i = 0; i < 260; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(40);
      const s = await page.evaluate(() => {
        const el = document.activeElement; if (!el || el === document.body) return null;
        const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
        const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || /rgb/.test(cs.boxShadow);
        const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, r.top + Math.min(r.height / 2, 20)));
        const hit = document.elementFromPoint(cx, cy);
        const covered = hit && !(el === hit || el.contains(hit) || hit.contains(el) || (el.labels && [...el.labels].some((l) => l.contains(hit))) || el.closest('label')?.contains(hit));
        const coverer = covered ? (hit.closest('.nav,[data-ticket-bar],.sticky-cta,.slide-ctrl') || hit).className : '';
        const name = (el.getAttribute('aria-label') || el.textContent || el.value || el.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 50);
        return { tag: el.tagName, name, visible: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight, ring, covered: !!covered, coverer, skip: el.classList.contains('skip-link'), id: el.id };
      });
      if (!s) break;
      const key = s.tag + s.name + s.id;
      if (stops.length && stops[0].key === key) break;
      stops.push({ ...s, key });
      if (!s.visible && !s.skip) problems.push(`not visible: ${s.tag} "${s.name}"`);
      if (!s.ring) problems.push(`no focus ring: ${s.tag} "${s.name}"`);
      if (s.covered) problems.push(`covered by ${s.coverer}: ${s.tag} "${s.name}"`);
    }
    const first = stops[0];
    results.keyboard.push({ label, viewport: vp.width, stops: stops.length, firstStop: first ? `${first.tag} "${first.name}"` : '', problems: [...new Set(problems)] });
    console.log(`keyboard ${label} @${vp.width}: ${stops.length} stops, ${new Set(problems).size} problems`);
    await ctx.close();
  }
}

}
if (ONLY.includes('reflow')) {
// ---------- 4. reflow at 320 CSS px and 200% zoom (1280px window = 640 CSS px) ----------
for (const [label, path] of ROUTES) {
  for (const [kind, vp] of [['reflow', { width: 320, height: 640 }], ['zoom', { width: 640, height: 430 }]]) {
    const { page, ctx } = await open(path, { viewport: vp });
    const r = await page.evaluate(() => {
      const W = document.documentElement.clientWidth, cut = [];
      for (const el of document.querySelectorAll('main *, .site-header *, footer *')) {
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || el.closest('[aria-hidden="true"],.marquee,.band,.brick,.logo-mq,.spx-rail,.album-rail,.tlh-track,.rm-table-wrap,.c-rail,.c-slides-track,.table-scroll,.lb-strip,.sr-only,.fx')) continue;
        const rc = el.getBoundingClientRect(); if (!rc.width || !el.childNodes.length) continue;
        const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (hasText && (rc.right > W + 2 || rc.left < -2)) cut.push(`${el.tagName}.${[...el.classList].join('.')} "${el.textContent.trim().slice(0, 30)}"`);
        if (hasText && /(hidden|clip)/.test(cs.overflow) && el.scrollHeight > el.clientHeight + 4 && cs.textOverflow !== 'ellipsis' && !/(nowrap)/.test(cs.whiteSpace)) cut.push(`clipped ${el.tagName}.${[...el.classList].join('.')} "${el.textContent.trim().slice(0, 30)}"`);
      }
      return { scrollWidth: document.documentElement.scrollWidth, bodyScroll: document.body.scrollWidth, W, cut: [...new Set(cut)].slice(0, 8) };
    });
    (kind === 'reflow' ? results.reflow : results.zoom).push({ label, ...r, pass: !r.cut.length });
    console.log(`${kind} ${label}: ${r.cut.length ? r.cut.join(' | ') : 'ok'}`);
    await ctx.close();
  }
}

}
if (ONLY.includes('motion')) {
// ---------- 5. reduced motion + pause control ----------
for (const [label, path] of [['Home', 'index.html'], ['Events', 'events.html'], ['About', 'about.html'], ['Partner with 510', 'partners.html']]) {
  const { page, ctx } = await open(path, { reducedMotion: 'reduce' });
  await page.waitForTimeout(400);
  const before = await page.evaluate(() => [...document.querySelectorAll('.hero-slides .slide')].findIndex((s) => s.classList.contains('on')));
  await page.waitForTimeout(6000);
  const after = await page.evaluate(() => [...document.querySelectorAll('.hero-slides .slide')].findIndex((s) => s.classList.contains('on')));
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  const hidden = await page.evaluate(() => [...document.querySelectorAll('.reveal')].filter((e) => +getComputedStyle(e).opacity < 0.5).length);
  const rail = await page.evaluate(() => { const r = document.querySelector('.spx-rail'); return r ? r.scrollLeft : 0; });
  results.motion.push({ label, mode: 'prefers-reduced-motion: reduce', pass: before === after && running === 0 && hidden === 0 && rail === 0, detail: { slideshowAdvanced: before !== after, runningAnimations: running, hiddenRevealBlocks: hidden, flyerRailMoved: rail !== 0 } });
  await ctx.close();
  // motion toggle with normal settings
  const { page: p2, ctx: c2 } = await open(path);
  await p2.click('[data-motion-toggle]');
  await p2.waitForTimeout(300);
  const running2 = await p2.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length);
  const s1 = await p2.evaluate(() => [...document.querySelectorAll('.hero-slides .slide')].findIndex((s) => s.classList.contains('on')));
  await p2.waitForTimeout(6000);
  const s2 = await p2.evaluate(() => [...document.querySelectorAll('.hero-slides .slide')].findIndex((s) => s.classList.contains('on')));
  const pressed = await p2.getAttribute('[data-motion-toggle]', 'aria-pressed');
  results.motion.push({ label, mode: '"Pause animations" button', pass: running2 === 0 && s1 === s2 && pressed === 'true', detail: { loopingAnimationsStillRunning: running2, slideshowAdvanced: s1 !== s2, ariaPressed: pressed } });
  await c2.close();
}

}
if (ONLY.includes('contrast')) {
// ---------- 6. text contrast on every hero photo and on button states ----------
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const [label, path] of [...ROUTES.filter(([, p]) => p !== 'one-pager.html')]) {
  for (const vp of [{ width: 1280, height: 860 }, { width: 390, height: 844 }]) {
    const { page, ctx } = await open(path, { viewport: vp, reducedMotion: 'reduce' });
    const slides = await page.$$eval('.hero-slides .slide', (s) => s.length) || 1;
    for (let si = 0; si < slides; si++) {
      await page.evaluate((i) => { const s = [...document.querySelectorAll('.hero-slides .slide')]; s.forEach((x, k) => x.classList.toggle('on', k === i)); }, si);
      await page.waitForTimeout(700);
      const boxes = await page.evaluate(() => {
        const hero = document.querySelector('.hero, .evp-hero'); if (!hero) return [];
        const out = [];
        hero.querySelectorAll('h1, .lede, .eyebrow, .kicker, .evp-facts dt, .evp-facts dd, .evp-tagline, .tlink, .crumbs a, .fine, .hero-stats span, .hero-stats b').forEach((el) => {
          // measure the line boxes the text actually sits on, not the element's full width
          const range = document.createRange(); range.selectNodeContents(el);
          const cs = getComputedStyle(el); const m = cs.color.match(/[\d.]+/g).map(Number);
          [...range.getClientRects()].filter((r) => r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight).slice(0, 8).forEach((r) =>
            out.push({ sel: el.tagName + '.' + [...el.classList].join('.'), text: el.textContent.trim().slice(0, 24), box: { x: r.left, y: r.top, w: r.width, h: r.height }, color: m.slice(0, 3), size: parseFloat(cs.fontSize), weight: +cs.fontWeight }));
        });
        return out;
      });
      // hide text, screenshot background, take the lightest/darkest pixels under each text box
      await page.addStyleTag({ content: '.hero *:not(.hero-bg):not(.slide):not(.hero-slides), .evp-hero *:not(.evp-hero-bg){color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;border-color:transparent!important;background-color:transparent!important;box-shadow:none!important;outline:none!important} .hero img,.evp-hero img,.hero svg,.slide-ctrl,.badge-spin,.tag{visibility:hidden!important} .hero h1,.hero h1 *,.evp-hero h1,.evp-hero h1 *{visibility:hidden!important}' });
      await page.waitForTimeout(100);
      for (const b of boxes) {
        const clip = { x: Math.max(0, b.box.x), y: Math.max(0, b.box.y), width: Math.min(b.box.w, vp.width - Math.max(0, b.box.x)), height: Math.min(b.box.h, vp.height - Math.max(0, b.box.y)) };
        if (clip.width < 2 || clip.height < 2) continue;
        const png = await page.screenshot({ clip });
        const px = await page.evaluate(async (data) => {
          const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
          const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
          const d = x.getImageData(0, 0, c.width, c.height).data; const ls = [];
          for (let i = 0; i < d.length; i += 16) ls.push([d[i], d[i + 1], d[i + 2]]);
          const L = (p) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
          ls.sort((a, b) => L(a) - L(b));
          return { p95: ls[Math.floor(ls.length * 0.95)], p05: ls[Math.floor(ls.length * 0.05)] };
        }, png.toString('base64'));
        const textLight = lum(b.color) > 0.5;
        const worst = textLight ? px.p95 : px.p05;
        const cr = ratio(b.color, worst);
        const large = b.size >= 24 || (b.size >= 18.66 && b.weight >= 700);
        results.contrast.push({ page: label, viewport: vp.width, slide: si + 1, element: b.sel, text: b.text, ratio: +cr.toFixed(2), required: large ? 3 : 4.5, pass: cr >= (large ? 3 : 4.5), against: '95th percentile background pixel' });
      }
      await page.reload({ waitUntil: 'networkidle' });
    }
    await ctx.close();
  }
}
// buttons, every state
{
  const { page, ctx } = await open(UP);
  const btns = [['.evp-hero .btn-blue', 'Primary button on dark'], ['.evp-sec.blue .btn-blue', 'Primary button on blue'], ['#partner .btn-green', 'Green button on blue'], ['.signup .btn-blue', 'Primary button in form'], ['.evp-toc a', 'Section link'], ['.faq summary, .e-faq summary', 'FAQ question']];
  for (const [sel, name] of btns) {
    const el = await page.$(sel); if (!el) continue;
    for (const state of ['default', 'hover', 'focus']) {
      await page.mouse.move(0, 0); await page.evaluate(() => document.activeElement?.blur());
      if (state === 'hover') await el.hover();
      if (state === 'focus') { await el.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); }
      await page.waitForTimeout(350);
      const c = await el.evaluate((e) => { const cs = getComputedStyle(e); const grad = (cs.backgroundImage.match(/rgba?\([^)]+\)/g) || []); let bg = cs.backgroundColor, a = e; if (grad.length) { const L = (s) => { const m = s.match(/[\d.]+/g).map(Number); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; }; const fgL = L(cs.color); bg = grad.sort((x, y) => Math.abs(L(x) - fgL) - Math.abs(L(y) - fgL))[0]; } while ((/transparent/.test(bg) || (/rgba/.test(bg) && +bg.match(/[\d.]+/g)[3] < 0.5)) && a.parentElement) { a = a.parentElement; bg = getComputedStyle(a).backgroundColor; } return { fg: cs.color, bg, outline: cs.outlineColor, ring: cs.boxShadow, parentBg: (() => { let p = e.parentElement, b = getComputedStyle(p).backgroundColor; while ((/transparent/.test(b) || (/rgba/.test(b) && +b.match(/[\d.]+/g)[3] < 0.5)) && p.parentElement) { p = p.parentElement; b = getComputedStyle(p).backgroundColor; } return b; })() }; });
      const n = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);
      const text = ratio(n(c.fg), n(c.bg));
      const row = { page: 'Event page', element: name, state, textRatio: +text.toFixed(2), pass: text >= 4.5 };
      if (state === 'focus') { const o = ratio(n(c.outline), n(c.parentBg)); const ringC = /rgb/.test(c.ring) ? ratio(n(c.ring), n(c.parentBg)) : 0; row.focusIndicatorRatio = +Math.max(o, ringC).toFixed(2); row.pass = row.pass && Math.max(o, ringC) >= 3; }
      results.contrast.push(row);
    }
  }
  await ctx.close();
}

}
await browser.close();
writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify(results, null, 1));
const fails = results.contrast.filter((c) => !c.pass);
console.log(`\ncontrast: ${results.contrast.length} checks, ${fails.length} below threshold`);
fails.slice(0, 20).forEach((f) => console.log('  ', JSON.stringify(f)));
console.log('flows:'); results.flows.forEach((f) => console.log(`  ${f.pass ? 'PASS' : 'FAIL'} ${f.flow}`, f.pass ? '' : JSON.stringify(f.detail)));
console.log('motion:'); results.motion.forEach((f) => console.log(`  ${f.pass ? 'PASS' : 'FAIL'} ${f.label} ${f.mode}`, f.pass ? '' : JSON.stringify(f.detail)));
