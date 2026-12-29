// HTML for generated pages and the generated parts of the hand-written pages.
// Every date, price, venue and ticket status is rendered as real HTML text.
import { stripEmoji } from './util.mjs';
import { esc, money, timeRange, dateRange, shortDate, monthDay, time, longDate, fmt, ymd } from './util.mjs';
import { priceSchedule, priceAt, SERIES } from './model.mjs';

const NEW_TAB = '<span class="sr-only"> (opens SweatPals in a new tab)</span>';
const ext = (href, label, cls = '', extra = '') => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener"${extra}>${label}${NEW_TAB}</a>`;

// ---------- shared chrome ----------
// Upcoming event pages listed under Events in the menu (set by the build).
let NAV_EVENTS = [];
export const setNavEvents = (list) => { NAV_EVENTS = list || []; };

export const navHtml = (b, active) => {
  const link = (href, label, key, cls = '') => `<li><a${cls ? ` class="${cls}"` : ''} href="${b}${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a></li>`;
  const short = (t) => String(t).replace(/\s+at\s+.*$/i, '').replace(/:.*$/, '');
  const events = `<li><a href="${b}events.html"${active === 'events' ? ' aria-current="page"' : ''}>Events</a></li>` + NAV_EVENTS.map((e) => `<li class="nav-ev"><a href="${b}${e.path}" aria-label="${esc(e.title)}, ${esc(e.when)}"><span class="nav-ev-dot" aria-hidden="true"></span>${esc(e.label || short(e.title))}</a></li>`).join('');
  return `<a class="skip-link" href="#main">Skip to main content</a>
<header class="site-header">
<nav class="nav" aria-label="Main">
  <a class="nav-logo" href="${b}index.html"><img src="${b}logo-white.png" alt="510 Society home" width="120" height="38"></a>
  <button class="burger" type="button" aria-expanded="false" aria-controls="nav-links"><span aria-hidden="true">☰</span><span class="sr-only">Menu</span></button>
  <ul class="nav-links" id="nav-links">${link('index.html', 'Home', 'home')}${link('about.html', 'About', 'about')}${events}${link('partners.html', 'Partner with 510', 'partners', 'nav-cta')}</ul>
</nav>
</header>`;
};

export const footerHtml = (b, config) => `<footer class="foot">
  <div class="wrap">
    <img class="foot-logo" src="${b}logo-white.png" alt="510 Society" width="160" height="50">
    <p class="foot-tag">A Bay Area social club for sport, wellness, and good company. Est. 2025.</p>
    <nav class="foot-links" aria-label="Footer"><a href="${b}events.html">Events</a><a href="${b}about.html">About</a><a href="${b}partners.html">Partner with 510</a><a href="${b}partners.html#connect">Investor inquiries</a><a href="https://instagram.com/510society_" target="_blank" rel="noopener">Instagram<span class="sr-only"> (opens in a new tab)</span></a><a href="https://tiktok.com/@510societyy" target="_blank" rel="noopener">TikTok<span class="sr-only"> (opens in a new tab)</span></a><a href="${esc(config.joinUrl)}" target="_blank" rel="noopener">SweatPals<span class="sr-only"> (opens in a new tab)</span></a></nav>
    <div class="foot-contact"><a href="mailto:${config.accommodationsEmail}">${config.accommodationsEmail}</a><span>Bay Area, California</span><button class="motion-toggle" type="button" aria-pressed="false" data-motion-toggle>Pause animations</button></div>
    <div class="foot-bot"><span>© <span data-year>2026</span> 510 Society</span><span>Rooted in Black joy. Inclusive to all.</span></div>
  </div>
</footer>`;

export const headHtml = ({ b, title, desc, canonical, image, imageAlt, jsonld, robots }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${robots ? `<meta name="robots" content="${robots}">\n` : ''}<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="510 Society">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:alt" content="${esc(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#14382B">
<link rel="canonical" href="${esc(canonical)}">
<link rel="icon" type="image/png" href="${b}favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${b}site.css?v=20261229n">
<script>document.documentElement.classList.add('js');try{if(localStorage.getItem('510-motion')==='off')document.documentElement.classList.add('motion-off')}catch(e){}</script>
<script data-goatcounter="https://510society.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>`;

// ---------- email capture ----------
export const listSignup = ({ id = 'list', heading = 'Get on the list', lede = 'New dates, presales and recaps go to the list first. They sell out fast.', b = '', config, source = '', series = '', waitlist = '', hLevel = 2, light = false }) => {
  const props = SERIES.filter((s) => !['Holiday', '510 Originals', 'Wellness Weekend'].includes(s.name));
  return `<form class="signup${light ? ' signup-light' : ''}" data-form="list" data-to="${esc(config.accommodationsEmail)}" action="https://formsubmit.co/${esc(config.accommodationsEmail)}" method="POST" novalidate aria-labelledby="${id}-h">
  <h${hLevel} class="signup-h" id="${id}-h">${esc(heading)}</h${hLevel}>
  <p class="signup-lede">${esc(lede)}</p>
  <div class="form-errors" tabindex="-1" hidden></div>
  <div class="signup-row">
    <div class="field"><label for="${id}-email">Email <span class="req">(required)</span></label><input id="${id}-email" name="email" type="email" required autocomplete="email" inputmode="email" aria-describedby="${id}-email-err"><p class="field-err" id="${id}-email-err" hidden></p></div>
    <div class="field"><label for="${id}-name">First name <span class="opt">(optional)</span></label><input id="${id}-name" name="name" autocomplete="given-name"></div>
  </div>
  <fieldset class="field chips-field"><legend>What are you into? <span class="opt">(optional)</span></legend><div class="chk-grid">${props.map((p, i) => `<label class="chk"><input type="checkbox" name="interests" value="${esc(p.name)}"${p.name === series ? ' checked' : ''}><span>${esc(p.name)}</span></label>`).join('')}</div></fieldset>
  <input type="hidden" name="_subject" value="New mailing list signup${source ? ': ' + esc(source) : ''}">
  <input type="hidden" name="list" value="Attendees">
  <input type="hidden" name="source" value="${esc(source)}">${waitlist ? `
  <input type="hidden" name="waitlist" value="${esc(waitlist)}">` : ''}
  <div class="hp" aria-hidden="true"><label>Leave this empty<input type="text" name="_honey" tabindex="-1" autocomplete="off"></label></div>
  <div class="form-end"><button class="btn btn-blue" type="submit">Join the list <span class="arr" aria-hidden="true">→</span></button><p class="form-msg" role="status" aria-live="polite"></p></div>
  <p class="fine">Prefer texts? ${ext(config.joinUrl, 'Join the 510 text list on SweatPals', 'tlink')}. We only email about 510 events. Unsubscribe any time by replying.</p>
</form>`;
};


// one-tap calendar + share helpers
const gcalUrl = (ev) => { const z = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); const end = ev.end || new Date(new Date(ev.start).getTime() + 2 * 3600e3).toISOString();
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ev.title) + '&dates=' + z(ev.start) + '/' + z(end) + '&details=' + encodeURIComponent((ev.tagline ? ev.tagline + '\n\n' : '') + (ev.url || '')) + '&location=' + encodeURIComponent(ev.venue?.address || ev.venue?.city || 'Bay Area'); };
const calLinks = (ev) => `<span class="cal-add"><span class="cal-add-k">Add to calendar:</span> <a class="c-link" href="${esc(gcalUrl(ev))}" target="_blank" rel="noopener">Google<span class="sr-only"> Calendar (opens in a new tab)</span></a> <a class="c-link" href="event.ics" download>Apple or Outlook<span class="sr-only"> (downloads a calendar file)</span></a></span>`;
const countdown = (ev) => ev.status.code === 'presale' && ev.salesStart ? `<p class="e-count is-sale" data-countdown="${esc(ev.salesStart)}" data-prefix="On sale" hidden></p>` : `<p class="e-count" data-countdown="${esc(ev.start)}" hidden></p>`;
const shareBtn = (ev) => `<button type="button" class="c-link e-share" data-share data-title="${esc(ev.title)}" data-text="${esc(ev.tagline || ev.title)}">Share with a friend</button>`;

// ---------- listings ----------
const chip = (d) => `<div class="date-chip" aria-hidden="true"><div class="m">${fmt(d, { month: 'short' })}</div><div class="d">${fmt(d, { day: 'numeric' })}</div></div>`;
const statusTag = (ev) => `<span class="tag st-${ev.status.code}"><i aria-hidden="true"></i>${esc(ev.status.short || ev.status.label)}</span>`;

export const card = (ev, b, i = 0, h = 3) => `<article class="ev-card reveal d${i % 3}" data-cat="${esc(ev.series.cat)}" data-end="${esc(ev.end || ev.start)}" style="--sc:${ev.series.color}">
  <div class="bg" style="background-image:url('${b}${esc(ev.artwork.src)}')" aria-hidden="true"></div>${chip(ev.start)}${statusTag(ev)}
  <span class="ev-series">${esc(ev.series.name)}</span>
  <h${h} class="ev-title"><a class="ev-link" href="${b}${ev.path}">${esc(ev.title)}</a></h${h}>
  <ul class="meta">
    <li><span class="sr-only">Date: </span>${esc(ev.when.card)}</li>
    <li><span class="sr-only">Venue: </span>${esc(ev.whereShort)}</li>
    <li><span class="sr-only">Tickets: </span>${esc(ev.price.short)}${ev.status.code === 'on-sale' ? '' : ` · ${esc(ev.status.label)}`}</li>
  </ul>
  <div class="row"><a class="tlink card-more" href="${b}${ev.path}">Details<span class="sr-only"> for ${esc(ev.title)}</span></a>${ev.ticket ? ext(ev.ticket.href, `${esc(ev.ticket.label)}<span class="sr-only"> for ${esc(ev.title)}</span> <span class="arr" aria-hidden="true">→</span>`, `btn ${ev.ticket.primary ? 'btn-blue' : 'btn-glass'} btn-sm`) : ''}</div>
</article>`;

export const feature = (ev, b) => `<article class="feature reveal" data-end="${esc(ev.end || ev.start)}" aria-labelledby="next-${ev.slug}">
  <div class="fi"><img src="${b}${esc(ev.artwork.src)}" alt="${esc(ev.artwork.alt)}" loading="lazy">${chip(ev.start)}</div>
  <div class="fb">
    <p class="eyebrow">Next up · ${esc(ev.series.name)}</p>
    <h3 id="next-${ev.slug}"><a href="${b}${ev.path}">${esc(ev.title)}</a></h3>
    ${ev.tagline ? `<p class="feature-tag">${esc(ev.tagline)}</p>` : ''}
    <p>${esc(ev.summary)}</p>
    <dl class="facts-list">
      <div><dt>Date</dt><dd>${esc(ev.when.date)}</dd></div>
      <div><dt>Time</dt><dd>${esc(ev.when.time)}</dd></div>
      <div><dt>Venue</dt><dd>${esc(ev.where)}</dd></div>
      <div><dt>Tickets</dt><dd>${esc(ev.price.text)}${ev.price.tbd ? '' : `. ${esc(ev.status.label)}.`}</dd></div>
    </dl>
    <div class="hero-btns">${ev.ticket ? ext(ev.ticket.href, `${esc(ev.ticket.label)} <span class="arr" aria-hidden="true">→</span>`, 'btn btn-blue') : ''}<a class="tlink" href="${b}${ev.path}">Event details<span class="sr-only">: ${esc(ev.title)}</span></a></div>
  </div>
</article>`;

const emptyUpcoming = (b, config) => `<div class="empty glass"><p class="tag"><i aria-hidden="true"></i>New dates loading</p>
  <h3>The next one is almost here</h3><p>New dates drop to our list first, and they sell out fast.</p>
  <a class="btn btn-blue" href="#list">Join the list <span class="arr" aria-hidden="true">→</span></a></div>`;

const evImg = (ev) => ev.campaign.image || ev.artwork.src || ev.heroPhoto;
const isFlyerImg = (ev) => !ev.campaign.image && ev.artwork.isFlyer;
const shortStatus = (ev) => (ev.status.code === 'on-sale' ? 'On sale' : ev.status.short || ev.status.label);

export const homeUpcoming = (model, b, config) => {
  const list = model.upcoming;
  const wd = list[0] ? new Date(list[0].start).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/Los_Angeles' }) : 'weekend';
  const head = `<header class="c-sec-head"><h2 class="c-display c-h2" id="upnext-h">Your next <em>${wd}</em></h2><div class="c-head-end"><a class="c-link" href="${b}events.html">Full calendar</a>${list.length > 1 ? `<div class="c-rail-ctrl" data-feature-ctrl><button type="button" class="c-rail-btn" data-feature-pause aria-pressed="false"><span class="fp-ic" aria-hidden="true">❚❚</span><span class="fp-lab sr-only">Pause event highlights</span></button>${list.map((e, i) => `<button type="button" class="c-fdot" data-feature-dot aria-current="${i === 0}"><span class="sr-only">Show ${esc(e.title)}</span></button>`).join('')}<button type="button" class="c-rail-btn" data-feature-prev aria-controls="upcoming-rail"><span aria-hidden="true">←</span><span class="sr-only">Previous event</span></button><button type="button" class="c-rail-btn" data-feature-next aria-controls="upcoming-rail"><span aria-hidden="true">→</span><span class="sr-only">Next event</span></button></div>` : ''}</div></header>`;
  if (!list.length) return `<section class="c-upcoming" id="upcoming" aria-labelledby="upnext-h"><div class="c-wrap">${head}<p class="c-empty">New dates drop to our list first, and they sell out fast. <a class="c-link" href="#list">Join the list</a></p></div></section>`;
  const card = (e, i) => {
    const img = evImg(e);
    return `<li class="c-card${i === 0 ? ' is-next is-active' : ''}" style="--ec:${e.campaign.color};--et:${e.campaign.text}" data-end="${esc(e.end || e.start)}"><article aria-labelledby="up-${e.slug}">
      <a class="c-card-img${isFlyerImg(e) ? ' is-flyer' : e.campaign.tint ? ' is-tint' : ''}" href="${b}${e.path}" tabindex="-1" aria-hidden="true">${isFlyerImg(e) ? `<span class="c-card-blur" style="background-image:url('${b}${esc(img)}')"></span>` : ''}<img src="${b}${esc(img)}" alt="" loading="${i < 2 ? 'eager' : 'lazy'}" style="object-position:${esc(e.campaign.position)}"></a>
      <div class="c-card-body">
        <p class="c-series">${i === 0 ? 'Next up · ' : ''}${esc(e.series.name)}</p>
        <h3 class="c-display c-h3" id="up-${e.slug}"><a href="${b}${e.path}">${esc(e.title)}</a></h3>
        ${e.tagline ? `<p class="c-tagline">${esc(e.tagline)}</p>` : ''}${i === 0 ? countdown(e) : ''}
        <dl class="c-facts">
          <div><dt>Date</dt><dd>${esc(e.when.date)}</dd></div>
          <div><dt>Time</dt><dd>${esc(e.when.time)}</dd></div>
          <div><dt>Venue</dt><dd>${esc(e.where)}</dd></div>
          <div><dt>Tickets</dt><dd>${esc(e.price.text)}${e.price.tbd ? '' : `. ${esc(e.status.label)}.`}</dd></div>
        </dl>
        <div class="c-actions">${e.ticket ? ext(e.ticket.href, `${esc(e.ticket.label)}<span class="sr-only"> for ${esc(e.title)}</span>`, 'c-btn') : ''}<a class="c-link" href="${b}${e.path}">Event details<span class="sr-only">: ${esc(e.title)}</span></a></div>
      </div>
    </article></li>`;
  };
  return `<section class="c-upcoming" id="upcoming" aria-labelledby="upnext-h" data-upcoming style="--up-a:${list[0].campaign.color};--up-b:${(list[1] || list[0]).campaign.color}">
  <div class="c-wrap">${head}</div>
  <div class="c-rail" id="upcoming-rail" data-rail data-feature tabindex="0" role="region" aria-label="Upcoming events. Scroll sideways to see more.">
    <ol class="c-rail-list" data-next-slot>${list.map(card).join('')}</ol>
  </div>
</section>`;
};

// Events calendar: one sharp row per edition. Date, city and ticket status up front.
const calRow = (ev, b, i = 0) => `<article class="ev-card cal-row reveal d${i % 3}" data-cat="${esc(ev.series.cat)}" data-end="${esc(ev.end || ev.start)}" style="--sc:${ev.accent.color}">
  <div class="cal-date" aria-hidden="true"><span class="cal-m">${fmt(ev.start, { month: 'short' })}</span><span class="cal-d">${fmt(ev.start, { day: 'numeric' })}</span><span class="cal-w">${fmt(ev.start, { weekday: 'short' })}</span></div>
  <a class="cal-img" href="${b}${ev.path}" tabindex="-1" aria-hidden="true"><img src="${b}${esc(evImg(ev))}" alt="" loading="lazy"></a>
  <div class="cal-main">
    <p class="cal-series"><img class="cal-ball" src="${b}${esc(ev.accent.ball)}" alt="" width="18" height="18">${esc(ev.series.name)}</p>
    <h3 class="cal-title"><a class="ev-link" href="${b}${ev.path}">${esc(ev.title)}</a></h3>
    <p class="cal-meta"><span>${esc(ev.when.time)}</span><span>${esc(ev.venue.announced && ev.venue.name && !/^\d/.test(ev.venue.name) ? `${ev.venue.name}, ${ev.venue.city || 'Bay Area'}` : ev.venue.city || 'Bay Area')}</span><span class="cal-status st-${ev.status.code}"><i aria-hidden="true"></i>${esc(ev.status.code === 'presale' && ev.salesStart ? `On sale ${fmt(ev.salesStart, { weekday: 'short', month: 'short', day: 'numeric' })}, ${time(ev.salesStart)}` : shortStatus(ev))}</span></p>
  </div>
  <div class="cal-act">${ev.ticket ? ext(ev.ticket.href, `${esc(ev.ticket.label)}<span class="sr-only"> for ${esc(ev.title)}</span>`, 'c-btn') : ''}<a class="c-link" href="${b}${ev.path}">Details<span class="sr-only"> for ${esc(ev.title)}</span></a></div>
</article>`;

export const eventsUpcoming = (model, b, config) => model.upcoming.length
  ? `<div class="cal-list" data-events-grid>${model.upcoming.map((e, i) => calRow(e, b, i)).join('')}</div><p class="filter-status sr-only" role="status" aria-live="polite" data-filter-status></p>`
  : emptyUpcoming(b, config);

export const archive = (model, b) => `<ol class="archive" reversed>${model.past.map((e) => `<li class="arc" style="--sc:${e.accent.color}">
  <img src="${b}${esc(e.artwork.src)}" alt="" loading="lazy" width="96" height="120">
  <div><p class="arc-when"><time datetime="${ymd(e.start)}">${esc(longDate(e.start))}</time> · ${esc(e.series.name)}</p>
  <h3><a href="${b}${e.path}">${esc(e.title)}</a></h3>
  <p class="arc-meta">${esc(e.whereShort)}${e.going ? ` · ${e.going.toLocaleString('en-US')} went` : ''}${e.recap?.photos?.length ? ` · ${e.recap.photos.length} photos` : ''}</p></div>
</li>`).join('')}</ol>`;

// ---------- properties (formats) ----------
export const formatsSection = (roadmap) => {
  const shown = roadmap.properties.filter((p) => p.name !== 'Holiday');
  const photos = { 'Pilates + Prosecco': ['pk-action.jpg', '50% 45%'], 'Tennis + Tequila': ['tennis-rally.jpg', '50% 18%'], 'Pickleball + Palomas': ['pickle-orange.jpg', '50% 30%'], 'Culture nights': ['g-henny-bar.jpg', '50% 40%'], 'Ebony Fit': ['g-trap-big.jpg', '50% 50%'], 'Canvas + Cabernet': ['g-canvas.jpg', '50% 35%'] };
  const kicker = { 'Pilates + Prosecco': 'The most viral', 'Tennis + Tequila': 'The flagship', 'Pickleball + Palomas': 'The trendiest', 'Culture nights': 'The culture', 'Ebony Fit': 'New for 2027', 'Canvas + Cabernet': 'The night out' };
  return `<div class="fx">${shown.map((p) => `<article class="fxp reveal" style="--hc:${p.color}" tabindex="0" aria-labelledby="fx-${p.name.replace(/\W+/g, '')}"><div class="bg" style="background-image:url('${(photos[p.name] || ['g-marquee.jpg'])[0]}');background-position:${(photos[p.name] || [0, 'center'])[1]}" aria-hidden="true"></div><span class="fxv" aria-hidden="true">${esc(p.name).replace(' + ', '&nbsp;+ ')}</span><div class="fxb"><span class="fxt">${esc(kicker[p.name] || '')}</span><h3 id="fx-${p.name.replace(/\W+/g, '')}">${esc(p.name)}</h3><p>${esc(p.about)}</p></div></article>`).join('')}</div>`;
};

// ---------- roadmap (table for wide screens, list for narrow) ----------
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const itemWhen = (it) => it.when || (it.date ? fmt(it.date + 'T12:00:00Z', { month: 'short', day: 'numeric' }) + (it.end ? ` to ${fmt(it.end + 'T12:00:00Z', { month: 'short', day: 'numeric' })}` : '') : MONTH[it.month - 1]);
export const roadmapHtml = (rm) => {
  const props = rm.properties.map((p) => ({ ...p, items: rm.items.filter((i) => i.property === p.name) })).filter((p) => p.items.length);
  const label = (it) => `${it.title}${it.edition ? `: ${it.edition}` : ''}`;
  const table = `<div class="rm-table-wrap"><table class="rm-table">
  <caption class="sr-only">${rm.year} roadmap by property and month. ${esc(rm.note)}</caption>
  <thead><tr><th scope="col">Property</th>${MON.map((m, i) => `<th scope="col"><abbr title="${MONTH[i]}">${m}</abbr></th>`).join('')}<th scope="col">Total</th></tr></thead>
  <tbody>${props.map((p) => `<tr style="--c:${p.color}"><th scope="row"><span class="rm-name">${esc(p.name)}</span><span class="rm-about">${esc(p.about)}</span></th>${MON.map((_, i) => { const its = p.items.filter((it) => it.month === i + 1); return `<td>${its.map((it) => `<span class="rm-pin${it.status === 'confirmed' ? ' is-confirmed' : ''}${it.partnerSlot ? ' is-slot' : ''}"><span class="dot" aria-hidden="true"></span><span class="rm-lab">${esc(it.edition || it.title)}<span class="sr-only">, ${esc(label(it))}, ${esc(itemWhen(it))}, ${it.status === 'confirmed' ? 'confirmed' : 'planned'}${it.partnerSlot ? ', partner slot open' : ''}</span></span></span>`).join('')}</td>`; }).join('')}<td class="rm-tot">${p.items.length} ${p.items.length === 1 ? 'event' : 'events'}</td></tr>`).join('')}</tbody>
</table></div>`;
  const list = `<ol class="rm-list">${MONTH.map((m, i) => { const its = rm.items.filter((it) => it.month === i + 1); if (!its.length) return ''; return `<li><h3 class="rm-month">${m} ${rm.year}</h3><ul>${its.map((it) => { const p = rm.properties.find((x) => x.name === it.property) || {}; return `<li style="--c:${p.color || '#fff'}"><span class="dot" aria-hidden="true"></span><div><p class="rm-li-t">${esc(label(it))}</p><p class="rm-li-m">${esc(itemWhen(it))} · ${esc(it.property)} · ${it.status === 'confirmed' ? 'Confirmed' : 'Planned'}${it.partnerSlot ? ' · <strong>Partner slot open</strong>' : ''}</p></div></li>`; }).join('')}</ul></li>`; }).join('')}</ol>`;
  const legend = `<ul class="rm-legend" aria-label="Legend"><li><span class="rm-pin is-confirmed"><span class="dot" aria-hidden="true"></span></span>Confirmed</li><li><span class="rm-pin"><span class="dot" aria-hidden="true"></span></span>Planned</li><li><span class="rm-pin is-slot"><span class="dot" aria-hidden="true"></span></span>Partner slot open</li></ul>`;
  return `${legend}${table}${list}<p class="rm-note">${esc(rm.note)} ${rm.items.length} moments across ${props.length} properties.</p>`;
};

// ---------- event page ----------
const tierBlock = (ev, tier, now, h = 3) => {
  const cur = priceAt(tier, ev.salesStart && new Date(ev.salesStart) > new Date(now) ? ev.salesStart : now);
  const sched = ev.phase === 'upcoming' ? priceSchedule(tier, ev.salesStart, ev.start, now) : [];
  const desc = stripEmoji(tier.description || '').replace(/\s*[—–]\s*/g, ', ').trim();
  const listy = /^(VIP includes|Your ticket includes|Each ticket includes|Includes)/i.test(desc) || /\bincludes?:/i.test(desc);
  const includes = tier.includes || (desc && listy ? desc.replace(/^(VIP includes|Your ticket includes|Each ticket includes):?\s*/i, '').split(/,\s*(?:and\s+|as well as\s+)?|\s+&\s+(?=\d)/).map((s) => s.replace(/[.!]+$/, '').replace(/^\(\d\)\s*/, '').trim()).filter((s) => s.length > 2 && s.length < 90) : []);
  const isVip = /vip/i.test(tier.name);
  return `<article class="tier-card${isVip ? ' is-vip' : ''}" aria-labelledby="tier-${esc(tier.name.replace(/\W+/g, '-'))}">
  <h${h} id="tier-${esc(tier.name.replace(/\W+/g, '-'))}">${esc(tier.name)}</h${h}>
  ${ev.price.tbd ? '<p class="tier-price">See pricing on SweatPals</p>' : `<p class="tier-price">${money(cur.price)}${cur.label ? `<span class="tier-offer"> ${esc(cur.label)}${ev.status.code === 'presale' ? ' price when sales open' : ''}</span>` : ''}</p>`}
  ${tier.maxTickets && ev.phase === 'upcoming' ? `<p class="tier-note">Limited to ${tier.maxTickets} tickets.</p>` : ''}
  ${!includes.length && desc ? `<p class="tier-desc">${esc(desc)}</p>` : ''}${includes.length ? `<p class="tier-inc-h">Includes</p><ul class="tier-inc">${includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  ${tier.note ? `<p class="tier-note">${esc(tier.note)}</p>` : ''}
  ${sched.length > 1 && !ev.price.tbd ? `<table class="price-table"><caption>${esc(tier.name)} pricing schedule (Pacific Time)</caption><thead><tr><th scope="col">Price window</th><th scope="col">Dates</th><th scope="col">Price</th></tr></thead><tbody>${sched.map((r) => `<tr><th scope="row">${esc(r.name)}</th><td>${esc(shortDate(r.start))}, ${esc(time(r.start))} to ${esc(shortDate(r.end))}, ${esc(time(r.end))}</td><td>${money(r.price)}</td></tr>`).join('')}</tbody></table>` : ''}
</article>`;
};

const tierClub = (ev, tier, now) => {
  const at = ev.salesStart && new Date(ev.salesStart) > new Date(now) ? ev.salesStart : now;
  const cur = priceAt(tier, at);
  const sched = ev.phase === 'upcoming' ? priceSchedule(tier, ev.salesStart, ev.start, now) : [];
  const desc = stripEmoji(tier.description || '').replace(/\s*[—–]\s*/g, ', ').trim();
  const listy = /^(VIP includes|Your ticket includes|Each ticket includes|Includes)/i.test(desc) || /\bincludes?:/i.test(desc);
  const includes = tier.includes || (desc && listy ? desc.replace(/^(VIP includes|Your ticket includes|Each ticket includes|Includes):?\s*/i, '').split(/,\s*(?:and\s+)?/).map((x) => x.replace(/[.!]+$/, '').trim()).filter((x) => x.length > 2 && x.length < 90) : []);
  return `<div class="e-tier">
    <h3>${esc(tier.name)}</h3>
    ${ev.price.tbd ? '<p class="e-tier-price"><small>See pricing on SweatPals</small></p>' : `<p class="e-tier-price">${money(cur.price)}${cur.label ? `<small>${esc(cur.label)}${ev.status.code === 'presale' ? ' price when sales open' : ''}</small>` : ''}</p>`}
    ${!includes.length && desc ? `<p>${esc(desc)}</p>` : ''}
    ${includes.length ? `<ul>${includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${tier.note ? `<p class="e-fine">${esc(tier.note)}</p>` : ''}
    ${sched.length > 1 && !ev.price.tbd ? `<table class="e-price-table"><caption>${esc(tier.name)} pricing schedule (Pacific Time)</caption><thead><tr><th scope="col">Price window</th><th scope="col">Dates</th><th scope="col">Price</th></tr></thead><tbody>${sched.map((r) => `<tr><th scope="row">${esc(r.name)}</th><td>${esc(shortDate(r.start))}, ${esc(time(r.start))} to ${esc(shortDate(r.end))}, ${esc(time(r.end))}</td><td>${money(r.price)}</td></tr>`).join('')}</tbody></table>` : ''}
  </div>`;
};


// Home: past editions as a sideways rail, each opening its recap page.
// The next event, pinned in the Home hero so it's never more than a glance away.
export const homeNext = (model, b) => {
  const e = model.upcoming[0]; if (!e) return '';
  return `<a class="hero-next" href="${b}${e.path}" style="--sc:${e.accent.color}"><img class="hn-ball" src="${b}${esc(e.accent.ball)}" alt="" width="40" height="40"><span class="hn-txt"><span class="hn-k">Next up</span><span class="hn-t">${esc(e.title)}</span><span class="hn-d">${esc(e.when.card)} · ${esc(e.venue.city || 'Bay Area')} · ${esc(shortStatus(e))}</span></span><span class="hn-arr" aria-hidden="true">→</span></a>`;
};

export const homePast = (model, b) => {
  const past = [...model.past].sort((x, y) => new Date(y.start) - new Date(x.start)).slice(0, 10);
  if (!past.length) return '';
  const img = (e) => (e.recap?.photos?.[0]?.src) || e.heroPhoto || e.artwork.src;
  return `<section class="c-past" aria-labelledby="past-h" data-rail-wrap>
  <div class="c-wrap"><header class="c-sec-head"><h2 class="c-display c-h2" id="past-h">Past <em class="hl-p">events</em></h2><div class="c-head-end"><a class="c-link" href="${b}events.html#archive">See all</a><div class="c-rail-ctrl" data-rail-ctrl hidden><button type="button" class="c-rail-btn" data-rail-pause aria-pressed="false"><span class="rp-ic" aria-hidden="true">❚❚</span><span class="rp-lab sr-only">Pause scrolling</span></button><button type="button" class="c-rail-btn" data-rail-prev aria-controls="past-rail"><span aria-hidden="true">←</span><span class="sr-only">Earlier events</span></button><button type="button" class="c-rail-btn" data-rail-next aria-controls="past-rail"><span aria-hidden="true">→</span><span class="sr-only">More past events</span></button></div></div></header></div>
  <div class="c-rail" id="past-rail" data-rail data-auto tabindex="0" role="region" aria-label="Past events. Scroll sideways to see more.">
    <ol class="c-rail-list">${past.map((e) => `<li class="c-card c-past-card" style="--ec:${e.campaign.color}"><a class="c-past-link" href="${b}${e.path}"><img src="${b}${esc(img(e))}" alt="" loading="lazy"><span class="c-past-body"><span class="c-past-series">${esc(e.series.name)}</span><span class="c-past-title">${esc(e.title)}</span><span class="c-past-date">${esc(e.when.date)}</span></span></a></li>`).join('')}</ol>
  </div>
</section>`;
};

export function eventPage(ev, ctx) {
  const { config, now, b = '../../' } = ctx;
  const canonical = `${config.siteUrl}${ev.path}`;
  const shareImg = `${config.siteUrl}${ev.campaign.image || ev.artwork.src}`;
  const past = ev.phase === 'past';
  const canceled = ev.status.code === 'canceled';
  const t = ev.ticket;
  const c = ev.campaign;
  const desc = `${ev.title}: ${ev.when.date}, ${ev.when.time}, ${ev.venue.announced ? ev.where : ev.venue.city || 'Bay Area'}. ${past ? 'Recap and photos' : ev.status.label} from 510 Society.`;
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'Event', name: ev.title, startDate: ev.start, endDate: ev.end || undefined,
    eventStatus: `https://schema.org/${canceled ? 'EventCancelled' : ev.status.code === 'postponed' ? 'EventPostponed' : 'EventScheduled'}`,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: ev.venue.name || ev.venue.city || 'Bay Area', address: ev.venue.address || ev.venue.city || 'Bay Area, CA' },
    image: [shareImg], description: ev.summary, organizer: { '@type': 'Organization', name: '510 Society', url: config.siteUrl },
    offers: ev.price.amount ? { '@type': 'Offer', url: ev.url, price: (ev.price.amount / 100).toFixed(2), priceCurrency: 'USD', availability: `https://schema.org/${ev.status.code === 'sold-out' ? 'SoldOut' : ev.status.code === 'presale' ? 'PreOrder' : 'InStock'}` } : undefined,
  };
  const emb = !!(ev.checkout.embed && /^https:\/\/(www\.)?sweatpals\.com\/static\/embed\//.test(ev.checkout.embedSrc || '') && !past && !canceled);
  const alias = emb ? (ev.checkout.embedSrc.match(/[?&]eventAlias=([^&]+)/) || [])[1] : '';
  const wl = emb && alias && ev.status.code === 'presale' ? `https://sweatpals.com/embed/${alias}/checkout?waitlist=true&embedWidget=true&loader=false&size=lg&ticketCount=1${ev.checkout.waitlistTier ? `&priceTierId=${encodeURIComponent(ev.checkout.waitlistTier)}` : ''}` : '';
  const btn = wl ? `<a class="c-btn" href="${esc(wl)}" target="_blank" rel="noopener" data-waitlist>Join the waitlist<span class="sr-only"> for ${esc(ev.title)}</span></a>` : emb ? `<a class="c-btn" href="#tickets">${ev.status.code === 'presale' ? 'Save your spot' : esc(t?.label || 'Get tickets')}<span class="sr-only"> for ${esc(ev.title)}</span></a>` : t ? ext(t.href, `${esc(t.label)}<span class="sr-only"> for ${esc(ev.title)}</span>`, 'c-btn') : '';
  const where = ev.where;
  const typeHero = !c.image;
  const flyer = ev.artwork.isFlyer ? ev.artwork : null;

  const notice = canceled ? `<p class="e-notice" role="note"><strong>This event is canceled.</strong> If you bought a ticket, SweatPals will contact you about your order. Questions? <a href="mailto:${config.accommodationsEmail}">${config.accommodationsEmail}</a></p>`
    : ev.status.code === 'postponed' ? `<p class="e-notice" role="note"><strong>This event is postponed.</strong> New details will appear here as soon as they are on SweatPals.</p>`
    : ev.status.code === 'sold-out' ? `<p class="e-notice" role="note"><strong>Sold out.</strong> ${ev.waitlist ? 'Join the waitlist on SweatPals and we will let you know if a spot opens.' : 'Join the list to hear about the next one first.'}</p>`
    : '';

  const panel = `<div class="e-hero-panel">
      <nav class="e-crumbs" aria-label="Breadcrumb"><ol><li><a href="${b}events.html">Events</a></li><li><a href="${b}${ev.path}" aria-current="page">${esc(ev.title)}</a></li></ol></nav>
      <div class="ep-g ep-head"><div class="ep-top">${past ? '<p class="e-presents">510 Society presents</p>' : '<p class="e-presents"><span class="script-accent">You\'re invited</span></p>'}${!past && !canceled ? countdown(ev) : ''}</div>
      <h1 class="c-display e-title" id="evp-title">${esc(ev.title)}</h1>
      ${ev.tagline ? `<p class="e-tag">${esc(ev.tagline)}</p>` : ''}
      ${!past && ev.status.code === 'presale' && ev.salesStart ? '' : `<p class="e-status"><i aria-hidden="true"></i>${esc(past ? 'Past event' : ev.status.label)}</p>`}
      </div>
      <ul class="e-facts ep-g">
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg><div><span class="sr-only">Date and time: </span><b>${esc(ev.when.date)}</b><span>${esc(ev.when.time)}</span></div></li>
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10" r="2.4"/></svg><div><span class="sr-only">Venue: </span><b>${esc(String(where).split(', ')[0])}</b><span>${esc(String(where).split(', ').slice(1).join(', ') || ev.venue.city || 'Bay Area')}</span></div></li>
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 8.5a2 2 0 0 0 0 7V19h17v-3.5a2 2 0 0 1 0-7V5h-17z"/><path d="M14 5v14" stroke-dasharray="2 2.2"/></svg><div><span class="sr-only">Tickets: </span><b>${past ? 'This event has ended' : canceled ? 'Canceled' : esc(ev.price.text)}</b>${!past && !canceled && ev.status.code === 'presale' && ev.salesStart ? `<span>On sale ${esc(fmt(ev.salesStart, { weekday: 'short', month: 'short', day: 'numeric' }))}, ${esc(time(ev.salesStart))} PT</span>` : !past && !canceled ? `<span>${esc(ev.status.label)}</span>` : ''}</div></li>
      </ul>
      <div class="ep-g ep-foot"><div class="c-actions">${past ? `<a class="c-btn" href="#recap">See the recap</a>` : btn}${!past && !canceled && ev.tiers.length ? '<a class="c-link" href="#tickets">See ticket options</a>' : ''}</div>${!past && !canceled ? `<div class="e-extras">${calLinks(ev)}${shareBtn(ev)}</div>` : ''}</div>
    </div>`;
  // a real 510 photo behind type-led headers (same series first)
  const heroPhoto = ev.heroImage || (() => { if (!ctx.model) return null; const ps = [...ctx.model.past].sort((x, y) => new Date(y.start) - new Date(x.start));
    for (const pass of [true, false]) for (const pe of ps) { if (pass && pe.series.name !== ev.series.name) continue; const ph = (pe.recap?.photos || []).find((x) => x.alt); if (ph) return ph.src; } return null; })();
  const hero = typeHero
    ? `<header class="e-hero is-type" style="--ec:${c.color};--eink:${c.ink};--et:${c.text}" aria-labelledby="evp-title">${heroPhoto ? `<div class="e-hero-bg is-photo" style="background-image:url('${b}${esc(heroPhoto)}')" aria-hidden="true"></div>` : flyer ? `<div class="e-hero-bg" style="background-image:url('${b}${esc(flyer.src)}')" aria-hidden="true"></div>` : ''}${panel}${flyer ? `<div class="e-hero-flyer"><figure><img src="${b}${esc(flyer.src)}" alt="${esc(flyer.alt)}" width="540" height="675"></figure></div>` : ''}</header>`
    : `<header class="e-hero" style="--ec:${c.color};--eink:${c.ink};--et:${c.text}" aria-labelledby="evp-title"><div class="e-hero-img${c.tint ? ' is-tint' : ''}"><img src="${b}${esc(c.image)}" alt="${esc(c.alt)}" style="object-position:${esc(c.position)}" fetchpriority="high"></div>${panel}</header>`;

  const S = [];
  // About + key facts
  const aboutBody = past && ev.recap?.summary ? `<p>${esc(ev.recap.summary)}</p>` : ev.descriptionHtml || `<p>The full lineup for this date is on its way to SweatPals and will appear here automatically. Here is what a ${esc(ev.series.name)} usually looks like:</p><p>${esc(ev.series.blurb)}</p>`;
  S.push(`<section class="e-sec" id="about" aria-labelledby="about-h"><div class="c-wrap e-split">
    <div><h2 class="c-display c-h2" id="about-h">${past ? 'How it <em>went</em>' : 'What to <em>expect</em>'}</h2><div class="e-prose">${aboutBody}</div></div>
    ${past ? `<aside class="e-series" aria-label="About ${esc(ev.series.name)}" style="--sc:${ev.accent.color}"><img class="e-series-ball" src="${b}${esc(ev.accent.ball)}" alt="" width="56" height="56"><p class="c-kicker">The series</p><p class="e-series-n">${esc(ev.series.name)}</p><p>${esc(ev.series.blurb)}</p><div class="e-prog-cta"><a class="c-link" href="${b}events.html">More 510 events</a></div></aside>` : `<aside class="e-program" aria-labelledby="prog-h" style="--sc:${ev.accent.color}"><div class="e-program-top"><img class="e-series-ball" src="${b}${esc(ev.accent.ball)}" alt="" width="56" height="56"><h3 class="e-program-h" id="prog-h">The program</h3></div>${ev.program.length ? `<ul class="e-prog-list">${ev.program.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : `<ol class="e-prog">${ev.schedule.length ? ev.schedule.map((x) => `<li${x.time ? '' : ' class="is-sub"'}><b>${esc(x.time || x.item)}</b><span>${esc(x.time ? x.item : (x.item === ev.series.name ? ev.series.blurb : ''))}</span></li>`).join('') : ''}${ev.schedule.length ? '' : (() => { const multi = ev.end && ymd(ev.start) !== ymd(ev.end); const at = (d) => multi ? `${fmt(d, { weekday: 'short', month: 'short', day: 'numeric' })}, ${time(d)}` : time(d); return `<li><b>${esc(at(ev.start))}</b><span>We start</span></li><li><b>${esc(ev.series.name)}</b><span>${esc(ev.series.blurb)}</span></li>${ev.end ? `<li><b>${esc(at(ev.end))}</b><span>Wrap</span></li>` : ''}`; })()}</ol>`}<div class="e-prog-cta">${btn || ''}<a class="c-link" href="${b}events.html">More 510 events</a></div></aside>`}
  </div></section>`);

  // More photos: a sideways gallery from past editions of the same series (upcoming pages only).
  if (!past && ctx.model) {
    const collect = (same) => { const seen = new Set(); const out = [];
      for (const pe of [...ctx.model.past].sort((x, y) => new Date(y.start) - new Date(x.start))) {
        if (same && pe.series.name !== ev.series.name) continue;
        for (const ph of (pe.recap?.photos || []).slice(0, same ? 99 : 2)) if (!seen.has(ph.src) && ph.alt) { seen.add(ph.src); out.push(ph); }
      }
      return out; };
    let pics = collect(true); const own = pics.length >= 3; if (!own) pics = collect(false);
    const galName = own ? ev.series.name : '510';
    if (pics.length >= 3) S.push(`<section class="e-gallery" aria-labelledby="gal-h"><div class="c-wrap"><h2 class="c-display c-h2" id="gal-h">Past ${esc(galName)} <em class="hl-b">moments</em></h2></div><div class="brick-rail" tabindex="0" role="region" aria-label="Photos from past ${esc(galName)} events. Scroll sideways to see more.">${[0, 1].map((row) => `<ul class="brick-row">${pics.slice(0, 16).filter((_, i) => i % 2 === row).map((ph) => `<li class="e-gal-item"><img src="${b}${esc(ph.src)}" alt="${esc(ph.alt)}" loading="lazy"></li>`).join('')}</ul>`).join('')}</div></section>`);
  }
  if (c.band) S.push(`<figure class="e-band${c.tint ? ' is-tint' : ''}" style="--ec:${c.color}"><img src="${b}${esc(c.band)}" alt="${esc(ctx.alts?.[c.band] || '')}" loading="lazy"></figure>`);

  if (past) {
    const photos = ev.recap?.photos || [];
    const stats = [ev.going ? [ev.going.toLocaleString('en-US'), 'guests RSVPed on SweatPals'] : null, ev.sponsors.length ? [String(ev.sponsors.length), ev.sponsors.length === 1 ? 'brand partner' : 'brand partners'] : null, ...(ev.recap?.stats || []).map((x) => [x.value, x.label])].filter(Boolean);
    S.push(`<section class="e-sec" id="recap" aria-labelledby="recap-h"><div class="c-wrap">
      <div class="e-sec-head"><h2 class="c-display c-h2" id="recap-h">The <em>recap</em></h2></div>
      ${stats.length ? `<ul class="e-stats">${stats.map(([v, l]) => `<li><b>${esc(v)}</b><span>${esc(l)}</span></li>`).join('')}</ul>` : ''}
      ${photos.length ? `<h3 class="e-album-h" id="album-h">Photo album <span class="count">(${photos.length} photos)</span></h3><p class="e-fine">Select a photo to open it larger. Use the arrow keys to move between photos and Escape to close.</p><div class="brick-rail${photos.length < 7 ? ' is-few' : ''}" tabindex="0" role="region" aria-labelledby="album-h">${[0, 1].map((row) => `<ul class="brick-row">${photos.map((p, i) => [p, i]).filter(([, i]) => i % 2 === row).map(([p, i]) => `<li><button type="button" class="photo-btn" data-album="recap" data-index="${i}" aria-label="Open photo ${i + 1} of ${photos.length}: ${esc(p.alt)}"><img src="${b}${esc(p.src)}" alt="" loading="lazy"></button></li>`).join('')}</ul>`).join('')}</div><script type="application/json" id="album-recap">${JSON.stringify({ title: `${ev.title} photo album`, photos: photos.map((p) => ({ src: b + p.src, alt: p.alt })) }).replace(/</g, '\\u003c')}</script>` : '<p>Photos from this edition are coming soon.</p>'}
    </div></section>`);
  }

  if (!past && !canceled && (ev.tiers.length || emb)) {
    S.push(`<section class="e-sec${emb && !wl ? ' has-embed' : ''}" id="tickets" aria-labelledby="tickets-h" style="--ec:${c.color};--et:${c.text}"><div class="c-wrap">
      <div class="e-sec-head"><h2 class="c-display c-h2" id="tickets-h">${ev.tiers.length > 1 ? 'Tickets: GA or <em>VIP</em>' : '<em>Tickets</em>'}</h2></div>
      ${ev.tiers.length > 1 ? `<p class="c-lede">${esc(ev.price.text)}. Tickets are sold on SweatPals.</p>` : ''}
      <div class="e-ticket-wrap${ev.tiers.length === 1 ? ' is-single' : ''}"><div class="e-tickets">${ev.tiers.map((tier) => tierClub(ev, tier, now)).join('')}</div>
      <div class="e-ticket-cta">${ev.tiers.length === 1 ? `<p class="e-ticket-note">${esc(ev.status.code === 'presale' && ev.salesStart ? `On sale ${longDate(ev.salesStart)}, ${time(ev.salesStart)} PT` : ev.status.label)}. Sold on SweatPals.</p>` : ''}${btn}</div></div>
      ${ev.refundPolicy === 'no-refunds' ? '<p class="e-fine">All sales are final. Tickets are non-refundable.</p>' : ''}
      ${emb && !wl ? `<p class="c-lede e-embed-lede">Save your spot right here. Checkout is handled securely by SweatPals.</p><div class="sp-embed-wrap"${(() => { const cr = ev.checkout.crop?.[ev.status.code === 'presale' ? 'presale' : 'onsale']; return cr ? ` style="--crop-d:${+cr.desktop}px;--crop-m:${+cr.mobile}px"` : ''; })()}><div class="sp-embed" data-sp-embed="${esc(ev.checkout.embedSrc)}"></div></div>` : ''}
    </div></section>`);
  }

  // schedule items render inside The program card
  if (ev.lineup.length) S.push(`<section class="e-sec" id="lineup" aria-labelledby="lineup-h"><div class="c-wrap"><div class="e-sec-head"><h2 class="c-display c-h2" id="lineup-h">Who’s <em>leading</em></h2></div><ul class="e-partners">${ev.lineup.map((l) => `<li><span>${esc(l.role)}</span><b>${esc(l.name)}</b></li>`).join('')}</ul></div></section>`);
  if (ev.sponsors.length) S.push(`<section class="e-sec" id="partners" aria-labelledby="partners-h"><div class="c-wrap"><div class="e-sec-head"><h2 class="c-display c-h2" id="partners-h">${past ? 'The <em>partners</em>' : '<em>Partners</em>'}</h2></div><ul class="e-partners">${ev.sponsors.map((x) => `<li><b>${x.url ? `<a class="c-link" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}<span class="sr-only"> (opens in a new tab)</span></a>` : esc(x.name)}</b>${x.what ? `<span>${esc(x.what)}</span>` : ''}</li>`).join('')}</ul></div></section>`);

  const a = ev.access;
  S.push(`<section class="e-sec" id="venue" aria-labelledby="venue-h"><div class="c-wrap e-split">
    <div><div class="e-sec-head"><h2 class="c-display c-h2" id="venue-h">${past ? 'The <em class="hl-b">venue</em>' : 'Venue and <em class="hl-b">access</em>'}</h2></div>
    <dl class="e-keyfacts">
      ${ev.venue.announced && !ev.venue.name ? '' : `<div><dt>Venue</dt><dd>${esc(ev.venue.announced ? ev.venue.name : 'To be announced')}</dd></div>`}
      <div><dt>Address</dt><dd>${ev.venue.announced ? `${esc(ev.venue.address || ev.venue.name)}${ev.venue.lat ? `<br><a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(ev.venue.raw || ev.where)}" target="_blank" rel="noopener">Open in Google Maps<span class="sr-only"> (opens in a new tab)</span></a>` : ''}` : `${esc(ev.venue.city || 'Bay Area')}. The exact location is shared closer to the date.`}</dd></div>
      ${a?.items?.length ? a.items.map((x) => `<div><dt>${esc(x.label)}</dt><dd>${esc(x.value)}</dd></div>`).join('') : ''}
    </dl></div>
    ${past ? '' : `<div class="e-access"><h3>Access and accommodations</h3>
      ${a?.verified ? `<p><strong>Checked with the venue ${esc(a.verified)}.</strong></p>` : '<p>Step-free access, restrooms and parking details for this venue are being confirmed and will be posted here.</p>'}
      <p>Need an accommodation, a quiet spot, a seat or a support person? Email <a href="mailto:${config.accommodationsEmail}?subject=${encodeURIComponent('Accommodation request: ' + ev.title + ', ' + ev.when.short)}">${config.accommodationsEmail}</a> and tell us what would help.</p>
    </div>`}
  </div></section>`);

  if (ev.faq.length) S.push(`<section class="e-sec" id="faq" aria-labelledby="faq-h"><div class="c-wrap"><div class="e-sec-head"><h2 class="c-display c-h2" id="faq-h">Know before <em>you go</em></h2></div><div class="e-faq">${ev.faq.map((f) => `<details><summary>${esc(f.q)}</summary><div class="a"><p>${f.email ? esc(f.a).replace(esc(f.email), `<a href="mailto:${f.email}">${f.email}</a>`) : esc(f.a)}</p></div></details>`).join('')}</div></div></section>`);

  const nxt = ev.nextInSeries;
  const closing = past
    ? (nxt ? `<h2 class="c-display c-h2" id="close-h">Catch the <em>next one</em></h2><div class="e-duo-body"><p class="c-lede">${esc(nxt.title)} is on ${esc(nxt.when.date)}. Save your spot before it fills up.</p><div class="c-actions"><a class="c-btn" href="${b}${nxt.path}">See the next date</a></div></div>`
      : `<h2 class="c-display c-h2" id="close-h">Get the <em>next date</em> first</h2><div class="e-duo-body"><p class="c-lede">${esc(ev.series.name)} comes back around. Join the list and you will hear about the next one before anyone else.</p><div class="c-actions"><a class="c-btn" href="#list">Join the list</a></div></div>`)
    : `<h2 class="c-display c-h2" id="close-h">See you <em>there</em></h2><div class="e-duo-body"><p class="c-lede">${esc(ev.when.date)}, ${esc(ev.when.time)} at ${esc(ev.whereShort)}. Bring a friend and come as you are.</p>${t ? `<div class="c-actions">${btn}</div>` : ''}</div>`;
  S.push(`<div class="e-duo"><section class="e-close" aria-labelledby="close-h"><div class="c-wrap">${closing}</div></section>` + `<section class="e-pitch" id="partner" aria-labelledby="pitch-h"><div class="c-wrap"><h2 class="c-display c-h2" id="pitch-h">Bring your brand to <em>this event</em></h2><div class="e-duo-body"><p class="c-lede">Put your product in guests’ hands at ${esc(ev.series.name)}. Sampling, a bar, the mats, the goodie bags: we design the moment around your brand and send the recap after.</p><div class="c-actions"><a class="c-btn" href="${b}partners.html?event=${encodeURIComponent(ev.title + ', ' + ev.when.short)}#connect">Start a partner inquiry</a><a class="c-link" href="${b}partners.html#tiers">See partner packages</a></div></div></div></section></div>`);
  S.push(`<section class="e-list cta cta-form" id="list" aria-labelledby="list-h"><div class="bg" aria-hidden="true"></div><div class="c-wrap">${listSignup({ b, config, source: ev.title, series: ev.series.name, waitlist: ev.status.code === 'sold-out' && !ev.waitlist ? ev.title : '', light: true, heading: ev.status.code === 'sold-out' && !ev.waitlist ? 'Join the waitlist' : past ? 'Never miss another one' : 'Get on the list', lede: past ? `Hear about the next ${ev.series.name} before anyone else.` : 'Presales, new dates and recaps go to the list first.' })}</div></section>`);

  const IG = [];
  // Instagram strip: real 510 photos gliding sideways, each opening @510society_ on Instagram.
  if (!past && ctx.model) {
    const seen = new Set(); const pool = [];
    const add = (pe) => { for (const ph of (pe.recap?.photos || [])) if (ph.alt && !seen.has(ph.src)) { seen.add(ph.src); pool.push(ph); } };
    const byDate = [...ctx.model.past].sort((x, y) => new Date(y.start) - new Date(x.start));
    byDate.filter((pe) => pe.series.name === ev.series.name).forEach(add); byDate.forEach(add);
    const ig = 'https://www.instagram.com/510society_/';
    if (pool.length >= 4) IG.push(`<section class="e-sec e-ig" aria-labelledby="ig-h"><div class="c-wrap e-ig-head"><h2 class="c-display c-h2" id="ig-h">On the <em class="hl-p">gram</em></h2><a class="c-btn" href="${ig}" target="_blank" rel="noopener">Follow @510society_<span class="sr-only"> on Instagram (opens in a new tab)</span></a></div>
      <div class="ig-rail" tabindex="0" role="region" aria-label="510 Society photos. Each opens our Instagram."><ul class="ig-list">${pool.slice(0, 14).map((ph) => `<li><a href="${ig}" target="_blank" rel="noopener"><img src="${b}${esc(ph.src)}" alt="${esc(ph.alt)}" loading="lazy"><span class="ig-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.3" fill="currentColor"/></svg></span><span class="sr-only"> (opens Instagram in a new tab)</span></a></li>`).join('')}</ul></div>
      ${flyer && !typeHero ? `<div class="c-wrap"><p class="e-crops-note"><a class="c-link" href="${b}${esc(flyer.src)}">View the official flyer<span class="sr-only"> (image)</span></a></p></div>` : ''}
    </section>`);
  }

  S.push(...IG);
  // Page order: header, about + program, tickets + venue, know before you go, past photos,
  // see you there + bring your brand, on the gram, get on the list.
  const ORDER = [/id="about"/, /id="recap"/, /id="tickets"|id="venue"|e-tv/, /id="lineup"|id="partners"/, /id="faq"/, /class="e-gallery"/, /class="e-duo"/, /e-ig/, /class="e-list"/];
  const rankOf = (h) => { const i = ORDER.findIndex((re) => re.test(h)); return i < 0 ? 99 : i; };
  const ordered = S.filter((h) => !/class="e-band/.test(h) || past).map((h, i) => [h, i]).sort((a, b) => rankOf(a[0]) - rankOf(b[0]) || a[1] - b[1]).map(([h]) => h);
  // tickets and venue sit side by side
  const ti = ordered.findIndex((h) => /id="tickets"/.test(h)), vi = ordered.findIndex((h) => /id="venue"/.test(h));
  if (ti > -1 && vi > -1) { const tv = `<div class="e-tv">${ordered[ti]}${ordered[vi]}</div>`; ordered.splice(Math.max(ti, vi), 1); ordered.splice(Math.min(ti, vi), 1, tv); }
  S.length = 0; S.push(...ordered);

  return `${headHtml({ b, title: `${ev.title} · ${ev.when.short} · 510 Society`, desc, canonical, image: shareImg, imageAlt: c.image ? c.alt : ev.artwork.alt, jsonld }).replace('<link rel="stylesheet" href="' + b + 'site.css?v=20261229n">', '<link rel="stylesheet" href="' + b + 'site.css?v=20261229n">\n<link rel="stylesheet" href="' + b + 'club.css?v=20261229n">\n<link rel="stylesheet" href="' + b + 'v3.css?v=20261229n">')}
<body class="club club-nav home-club evp ${past ? 'is-past' : ''}${/^#(0|1|2)/i.test(c.ink) ? ' ink-dark' : ''}" style="--ec:${c.color};--eink:${c.ink};--et:${c.text}">
${navHtml(b, 'events')}
<main id="main" tabindex="-1">
${hero}
${notice}
${S.join('\n')}
</main>
${t && !past ? `<aside class="ticket-bar" aria-label="Tickets for ${esc(ev.title)}" data-ticket-bar hidden><div class="tb-in"><img class="tb-ball" src="${b}${esc(ev.accent.ball)}" alt="" width="40" height="40"><p class="tb-t"><span class="tb-name">${esc(ev.title)}</span><span class="tb-meta">${esc(ev.when.short)} · ${esc(ev.price.short)} · ${esc(ev.status.short || ev.status.label)}</span></p>${wl ? `<a class="btn btn-blue btn-sm" href="${esc(wl)}" target="_blank" rel="noopener" data-waitlist>Join the waitlist</a>` : emb ? `<a class="btn btn-blue btn-sm" href="#tickets">${esc(t.label)}</a>` : ext(t.href, `${esc(t.label)}`, 'btn btn-blue btn-sm')}</div></aside>` : ''}
${wl ? `<dialog class="wl-dialog" id="waitlist" aria-labelledby="wl-h" style="--ec:${ev.accent.color}"><div class="wl-head"><p class="c-kicker">${esc(ev.when.short)}</p><h2 class="c-display" id="wl-h">${esc(ev.title)}</h2><p class="wl-sub">Tickets go on sale ${esc(longDate(ev.salesStart))} at ${esc(time(ev.salesStart))} PT. Leave your details and SweatPals will let you know first.</p><button class="wl-x" type="button" aria-label="Close" data-wl-close>×</button></div><div class="wl-frame"><iframe data-src="${esc(wl)}" title="SweatPals waitlist for ${esc(ev.title)}" loading="lazy"></iframe></div></dialog>` : ''}
${footerHtml(b, config)}
<script src="${b}site.js?v=20261229n"></script>
</body>
</html>
`;
}

export function withdrawnPage(slug, ctx) {
  const { config, b = '../../' } = ctx;
  return `${headHtml({ b, title: 'Event no longer listed · 510 Society', desc: 'This 510 Society event is no longer listed.', canonical: `${config.siteUrl}events/${slug}/`, image: `${config.siteUrl}share.jpg`, imageAlt: '510 Society', robots: 'noindex' })}
<body class="evp">
${navHtml(b, 'events')}
<main id="main" tabindex="-1"><section class="evp-hero is-simple" aria-labelledby="evp-title"><div class="wrap"><p class="eyebrow">510 Society</p><h1 class="display h1" id="evp-title">This event is no longer listed</h1><p class="lede">It may have moved or been taken down. See what’s coming up next.</p><div class="hero-btns"><a class="btn btn-blue" href="${b}events.html">See upcoming events <span class="arr" aria-hidden="true">→</span></a></div></div></section></main>
${footerHtml(b, config)}
<script src="${b}site.js?v=20261229n"></script>
</body>
</html>
`;
}

export function icsFile(ev, config) {
  const d = (x) => new Date(x).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const fold = (s) => String(s).replace(/[,;\\]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//510 Society//Events//EN', 'BEGIN:VEVENT', `UID:${ev.key}@510society`, `DTSTAMP:${d(ev.updatedAt || ev.start)}`, `DTSTART:${d(ev.start)}`, `DTEND:${d(ev.end || new Date(new Date(ev.start).getTime() + 3 * 3600e3))}`, `SUMMARY:${fold(ev.title + ' · 510 Society')}`, `LOCATION:${fold(ev.venue.announced ? ev.where : ev.venue.city || 'Bay Area')}`, `DESCRIPTION:${fold(`Tickets: ${ev.url}\nDetails: ${config.siteUrl}${ev.path}`)}`, `URL:${config.siteUrl}${ev.path}`, ev.status.code === 'canceled' ? 'STATUS:CANCELLED' : 'STATUS:CONFIRMED', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
