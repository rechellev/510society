// HTML for generated pages and the generated parts of the hand-written pages.
// Every date, price, venue and ticket status is rendered as real HTML text.
import { stripEmoji } from './util.mjs';
import { esc, money, timeRange, dateRange, shortDate, monthDay, time, longDate, fmt, ymd } from './util.mjs';
import { priceSchedule, priceAt, SERIES } from './model.mjs';

const NEW_TAB = '<span class="sr-only"> (opens SweatPals in a new tab)</span>';
const ext = (href, label, cls = '', extra = '') => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener"${extra}>${label}${NEW_TAB}</a>`;

// ---------- shared chrome ----------
export const navHtml = (b, active) => {
  const link = (href, label, key, cls = '') => `<li><a${cls ? ` class="${cls}"` : ''} href="${b}${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a></li>`;
  return `<a class="skip-link" href="#main">Skip to main content</a>
<header class="site-header">
<nav class="nav" aria-label="Main">
  <a class="nav-logo" href="${b}index.html"><img src="${b}logo-white.png" alt="510 Society home" width="120" height="38"></a>
  <button class="burger" type="button" aria-expanded="false" aria-controls="nav-links"><span aria-hidden="true">☰</span><span class="sr-only">Menu</span></button>
  <ul class="nav-links" id="nav-links">${link('index.html', 'Home', 'home')}${link('events.html', 'Events', 'events')}${link('about.html', 'About', 'about')}${link('partners.html', 'Partner with 510', 'partners', 'nav-cta')}</ul>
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
<link href="https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,400..800;1,100,400..600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${b}site.css">
<script>document.documentElement.classList.add('js');try{if(localStorage.getItem('510-motion')==='off')document.documentElement.classList.add('motion-off')}catch(e){}</script>
<script data-goatcounter="https://510society.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>`;

// ---------- email capture ----------
export const listSignup = ({ id = 'list', heading = 'Get on the list', lede = 'New dates, presales and recaps go to the list first. They sell out fast.', b = '', config, source = '', hLevel = 2, light = false }) => {
  const props = SERIES.filter((s) => !['Collabs', '510 Originals'].includes(s.name));
  return `<form class="signup${light ? ' signup-light' : ''}" data-form="list" data-to="${esc(config.accommodationsEmail)}" action="https://formsubmit.co/${esc(config.accommodationsEmail)}" method="POST" novalidate aria-labelledby="${id}-h">
  <h${hLevel} class="signup-h" id="${id}-h">${esc(heading)}</h${hLevel}>
  <p class="signup-lede">${esc(lede)}</p>
  <div class="form-errors" tabindex="-1" hidden></div>
  <div class="signup-row">
    <div class="field"><label for="${id}-email">Email <span class="req">(required)</span></label><input id="${id}-email" name="email" type="email" required autocomplete="email" inputmode="email" aria-describedby="${id}-email-err"><p class="field-err" id="${id}-email-err" hidden></p></div>
    <div class="field"><label for="${id}-name">First name <span class="opt">(optional)</span></label><input id="${id}-name" name="name" autocomplete="given-name"></div>
  </div>
  <fieldset class="field chips-field"><legend>What are you into? <span class="opt">(optional)</span></legend><div class="chk-grid">${props.map((p, i) => `<label class="chk"><input type="checkbox" name="interests" value="${esc(p.name)}"><span>${esc(p.name)}</span></label>`).join('')}</div></fieldset>
  <input type="hidden" name="_subject" value="New mailing list signup${source ? ': ' + esc(source) : ''}">
  <input type="hidden" name="list" value="Attendees">
  <input type="hidden" name="source" value="${esc(source)}">
  <div class="hp" aria-hidden="true"><label>Leave this empty<input type="text" name="_honey" tabindex="-1" autocomplete="off"></label></div>
  <div class="form-end"><button class="btn btn-blue" type="submit">Join the list <span class="arr" aria-hidden="true">→</span></button><p class="form-msg" role="status" aria-live="polite"></p></div>
  <p class="fine">Prefer texts? ${ext(config.joinUrl, 'Join the 510 text list on SweatPals', 'tlink')}. We only email about 510 events. Unsubscribe any time by replying.</p>
</form>`;
};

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
      <div><dt>Tickets</dt><dd>${esc(ev.price.text)}. ${esc(ev.status.label)}.</dd></div>
    </dl>
    <div class="hero-btns">${ev.ticket ? ext(ev.ticket.href, `${esc(ev.ticket.label)} <span class="arr" aria-hidden="true">→</span>`, 'btn btn-blue') : ''}<a class="tlink" href="${b}${ev.path}">Event details<span class="sr-only">: ${esc(ev.title)}</span></a></div>
  </div>
</article>`;

const emptyUpcoming = (b, config) => `<div class="empty glass"><p class="tag"><i aria-hidden="true"></i>New dates loading</p>
  <h3>The next one is almost here</h3><p>New dates drop to our list first, and they sell out fast.</p>
  <a class="btn btn-blue" href="#list">Join the list <span class="arr" aria-hidden="true">→</span></a></div>`;

export const homeUpcoming = (model, b, config) => {
  const [next, ...rest] = model.upcoming;
  if (!next) return `<section class="sec up-next" aria-labelledby="upnext-h"><div class="wrap"><div class="sec-head"><div><p class="eyebrow">Up next</p><h2 class="display h2" id="upnext-h">Your next <em>Saturday</em></h2></div><a class="tlink" href="events.html">Full calendar</a></div>${emptyUpcoming(b, config)}</div></section>`;
  return `<section class="sec up-next" aria-labelledby="upnext-h" data-upcoming>
  <div class="wrap">
    <div class="sec-head"><div><p class="eyebrow">Up next</p><h2 class="display h2" id="upnext-h">Your next <em>Saturday</em></h2></div><a class="tlink" href="events.html">Full calendar</a></div>
    <div data-next-slot>${feature(next, b)}</div>
    ${rest.length ? `<h3 class="sub-h">Also coming up</h3><div class="ev-grid" data-rest>${rest.map((e, i) => card(e, b, i, 4)).join('')}</div>` : ''}
  </div>
</section>`;
};

export const eventsUpcoming = (model, b, config) => model.upcoming.length
  ? `<div class="ev-grid" data-events-grid>${model.upcoming.map((e, i) => card(e, b, i)).join('')}</div><p class="filter-status sr-only" role="status" aria-live="polite" data-filter-status></p>`
  : emptyUpcoming(b, config);

export const archive = (model, b) => `<ol class="archive" reversed>${model.past.map((e) => `<li class="arc" style="--sc:${e.series.color}">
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
  ${ev.price.tbd ? '<p class="tier-price">Price announced when tickets go live</p>' : `<p class="tier-price">${money(cur.price)}${cur.label ? `<span class="tier-offer"> ${esc(cur.label)}${ev.status.code === 'presale' ? ' price when sales open' : ''}</span>` : ''}</p>`}
  ${tier.maxTickets && ev.phase === 'upcoming' ? `<p class="tier-note">Limited to ${tier.maxTickets} tickets.</p>` : ''}
  ${!includes.length && desc ? `<p class="tier-desc">${esc(desc)}</p>` : ''}${includes.length ? `<p class="tier-inc-h">Includes</p><ul class="tier-inc">${includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  ${tier.note ? `<p class="tier-note">${esc(tier.note)}</p>` : ''}
  ${sched.length > 1 && !ev.price.tbd ? `<table class="price-table"><caption>${esc(tier.name)} pricing schedule (Pacific Time)</caption><thead><tr><th scope="col">Price window</th><th scope="col">Dates</th><th scope="col">Price</th></tr></thead><tbody>${sched.map((r) => `<tr><th scope="row">${esc(r.name)}</th><td>${esc(shortDate(r.start))}, ${esc(time(r.start))} to ${esc(shortDate(r.end))}, ${esc(time(r.end))}</td><td>${money(r.price)}</td></tr>`).join('')}</tbody></table>` : ''}
</article>`;
};

export function eventPage(ev, ctx) {
  const { config, now, b = '../../', alts, model } = ctx;
  const canonical = `${config.siteUrl}${ev.path}`;
  const img = `${config.siteUrl}${ev.artwork.src}`;
  const past = ev.phase === 'past';
  const canceled = ev.status.code === 'canceled';
  const t = ev.ticket;
  const desc = `${ev.title}: ${ev.when.date}, ${ev.when.time}, ${ev.venue.announced ? ev.where : ev.venue.city || 'Bay Area'}. ${past ? 'Recap and photos' : ev.status.label} from 510 Society.`;
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'Event', name: ev.title, startDate: ev.start, endDate: ev.end || undefined,
    eventStatus: `https://schema.org/${canceled ? 'EventCancelled' : ev.status.code === 'postponed' ? 'EventPostponed' : 'EventScheduled'}`,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: ev.venue.name || ev.venue.city || 'Bay Area', address: ev.venue.address || ev.venue.city || 'Bay Area, CA' },
    image: [img], description: ev.summary, organizer: { '@type': 'Organization', name: '510 Society', url: config.siteUrl },
    offers: ev.price.amount ? { '@type': 'Offer', url: ev.url, price: (ev.price.amount / 100).toFixed(2), priceCurrency: 'USD', availability: `https://schema.org/${ev.status.code === 'sold-out' ? 'SoldOut' : ev.status.code === 'presale' ? 'PreOrder' : 'InStock'}` } : undefined,
  };
  const btn = t ? ext(t.href, `${esc(t.label)} <span class="arr" aria-hidden="true">→</span>`, `btn ${t.primary ? 'btn-blue' : 'btn-glass'} btn-lg`) : '';
  const sections = [];
  const toc = [];
  const sec = (id, title, body, cls = '') => { toc.push([id, title]); sections.push(`<section class="evp-sec ${cls}" id="${id}" aria-labelledby="${id}-h"><div class="wrap">${body.replace('%H%', `<h2 class="display h2" id="${id}-h">${title}</h2>`)}</div></section>`); };

  // Status notices
  const notice = canceled ? `<div class="evp-notice is-canceled" role="note"><strong>This event is canceled.</strong> If you bought a ticket, SweatPals will contact you about your order. Questions? <a href="mailto:${config.accommodationsEmail}">${config.accommodationsEmail}</a></div>`
    : ev.status.code === 'postponed' ? `<div class="evp-notice" role="note"><strong>This event is postponed.</strong> New details will appear here as soon as they are on SweatPals.</div>`
    : ev.status.code === 'sold-out' ? `<div class="evp-notice" role="note"><strong>Sold out.</strong> ${ev.waitlist ? 'Join the waitlist on SweatPals and we will let you know if a spot opens.' : 'Join the list to hear about the next one first.'}</div>`
    : ev.status.code === 'presale' ? `<div class="evp-notice is-presale" role="note"><strong>Tickets go on sale ${esc(longDate(ev.salesStart))} at ${esc(time(ev.salesStart))} PT.</strong> ${ev.presaleList ? 'Sign up on SweatPals for presale access.' : ''}</div>` : '';

  // About / experience
  const aboutBody = ev.descriptionHtml || `<p>The full lineup for this date is on its way to SweatPals and will appear here automatically. Here is what a ${esc(ev.series.name)} usually looks like:</p><p>${esc(ev.series.blurb)}</p>`;
  sec('about', past ? 'How it went' : 'What to expect', `<div class="evp-two"><div>%H%<div class="prose">${past && ev.recap?.summary ? `<p>${esc(ev.recap.summary)}</p>` : aboutBody}</div></div>
  <aside class="evp-series" style="--sc:${ev.series.color}" aria-label="About ${esc(ev.series.name)}"><img src="${b}${ev.series.ball}" alt="" width="64" height="64"><p class="eyebrow">The series</p><p class="evp-series-n">${esc(ev.series.name)}</p><p>${esc(ev.series.blurb)}</p><a class="tlink" href="${b}events.html">More 510 events</a></aside></div>`);

  // Recap (past)
  if (past) {
    const photos = ev.recap?.photos || [];
    const stats = [ev.going ? [ev.going.toLocaleString('en-US'), 'guests RSVPed on SweatPals'] : null, ev.sponsors.length ? [String(ev.sponsors.length), ev.sponsors.length === 1 ? 'brand partner' : 'brand partners'] : null, ...(ev.recap?.stats || []).map((s) => [s.value, s.label])].filter(Boolean);
    sec('recap', 'The recap', `%H%${stats.length ? `<ul class="recap-stats">${stats.map(([v, l]) => `<li><b>${esc(v)}</b><span>${esc(l)}</span></li>`).join('')}</ul>` : ''}
    ${photos.length ? `<h3 class="sub-h" id="album-h">Photo album <span class="count">(${photos.length} photos)</span></h3><p class="hint">Select a photo to open it larger. Use the arrow keys to move between photos and Escape to close.</p><ul class="photo-grid" aria-labelledby="album-h">${photos.map((p, i) => `<li><button type="button" class="photo-btn" data-album="recap" data-index="${i}" aria-label="Open photo ${i + 1} of ${photos.length}: ${esc(p.alt)}"><img src="${b}${esc(p.src)}" alt="" loading="lazy"></button></li>`).join('')}</ul><script type="application/json" id="album-recap">${JSON.stringify({ title: `${ev.title} photo album`, photos: photos.map((p) => ({ src: b + p.src, alt: p.alt })) }).replace(/</g, '\\u003c')}</script>` : '<p>Photos from this edition are coming soon.</p>'}`, 'light');
  }

  // Tickets
  if (!past && !canceled && ev.tiers.length) {
    const vip = ev.tiers.length > 1;
    sec('tickets', vip ? 'Tickets: GA or VIP' : 'Tickets', `%H%<p class="lede">${esc(ev.price.text)}. ${esc(ev.status.label)}. Tickets are sold on SweatPals${t?.checkout ? ' and this button takes you straight to checkout for this date' : ''}.</p>
    <div class="tier-grid">${ev.tiers.map((tier) => tierBlock(ev, tier, now)).join('')}</div>
    <div class="hero-btns">${btn}${t?.checkout ? ext(ev.url, 'Continue on SweatPals', 'tlink') : ''}</div>
    ${ev.refundPolicy === 'no-refunds' ? '<p class="fine">All sales are final. Tickets are non-refundable.</p>' : ''}
    ${ev.checkout.embed && t?.checkout ? `<div class="embed-wrap"><h3 class="sub-h" id="embed-h">Buy without leaving this page</h3><p class="hint">The SweatPals checkout opens in a dialog. If it does not work with your browser or screen reader, use <a href="${esc(t.href)}">Continue on SweatPals</a> instead.</p><div class="sp-embed" data-sp-embed="${esc(ev.checkout.embedSrc)}"></div></div>` : ''}`, 'blue');
  }
  // Past pricing summary for the record
  if (past && ev.tiers.length > 1) sec('tickets', 'How tickets worked', `%H%<div class="tier-grid">${ev.tiers.map((tier) => tierBlock(ev, tier, now)).join('')}</div>`);

  if (ev.schedule.length) sec('schedule', 'The schedule', `%H%<ol class="sched">${ev.schedule.map((s) => `<li><span class="sched-t">${esc(s.time)}</span><div><p class="sched-n">${esc(s.item)}</p>${s.detail ? `<p>${esc(s.detail)}</p>` : ''}</div></li>`).join('')}</ol>`);
  if (ev.lineup.length) sec('lineup', 'Who’s leading', `%H%<ul class="lineup">${ev.lineup.map((l) => `<li>${l.photo ? `<img src="${b}${esc(l.photo)}" alt="" width="120" height="120">` : ''}<p class="lu-role">${esc(l.role)}</p><p class="lu-name">${l.url ? `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name)}<span class="sr-only"> (opens in a new tab)</span></a>` : esc(l.name)}</p></li>`).join('')}</ul>`);
  if (ev.sponsors.length) sec('partners', past ? 'The partners who made it' : 'Partners', `%H%<ul class="sponsors">${ev.sponsors.map((s) => `<li><p class="sp-n">${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}<span class="sr-only"> (opens in a new tab)</span></a>` : esc(s.name)}</p>${s.what ? `<p class="sp-w">${esc(s.what)}</p>` : ''}</li>`).join('')}</ul>`);

  // Venue & access (always: accommodations contact)
  const a = ev.access;
  sec('venue', 'Venue and access', `%H%<div class="evp-two"><dl class="facts-list big">
      <div><dt>Venue</dt><dd>${esc(ev.venue.announced ? (ev.venue.name || 'Address') : 'To be announced')}</dd></div>
      <div><dt>Address</dt><dd>${ev.venue.announced ? `${esc(ev.venue.address || ev.venue.name)}${ev.venue.lat ? ` <a class="tlink" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(ev.venue.raw || ev.where)}" target="_blank" rel="noopener">Open in Google Maps<span class="sr-only"> (opens in a new tab)</span></a>` : ''}` : `${esc(ev.venue.city || 'Bay Area')}. The exact location is shared closer to the date.`}</dd></div>
      ${a?.items?.length ? a.items.map((x) => `<div><dt>${esc(x.label)}</dt><dd>${esc(x.value)}</dd></div>`).join('') : ''}
    </dl>
    <div class="access-box">
      <h3>Access and accommodations</h3>
      ${a?.verified ? `<p class="access-verified">Access details checked with the venue on ${esc(a.verified)}.</p>` : '<p>Step-free access, restrooms and parking details for this venue are being confirmed and will be posted here.</p>'}
      <p>Need an accommodation, a quiet spot, a seat or a support person? Email <a href="mailto:${config.accommodationsEmail}?subject=${encodeURIComponent('Accommodation request: ' + ev.title + ', ' + ev.when.short)}">${config.accommodationsEmail}</a> and tell us what would help.</p>
    </div></div>`, 'light');

  if (ev.faq.length) sec('faq', 'Before you book', `%H%<div class="faq">${ev.faq.map((f) => `<details><summary>${esc(f.q)}</summary><div class="faq-a"><p>${f.email ? esc(f.a).replace(esc(f.email), `<a href="mailto:${f.email}">${f.email}</a>`) : esc(f.a)}</p></div></details>`).join('')}</div>`);

  // Partner pitch on every edition
  sec('partner', 'Bring your brand to this event', `<div class="evp-two">%H%<div><p class="lede">Put your product in guests’ hands at ${esc(ev.series.name)}. Sampling, a bar, the mats, the goodie bags: we design the moment around your brand and send the recap after.</p><div class="hero-btns"><a class="btn btn-green" href="${b}partners.html?event=${encodeURIComponent(ev.title + ', ' + ev.when.short)}#connect">Start a partner inquiry <span class="arr" aria-hidden="true">→</span></a><a class="tlink" href="${b}partners.html">See the 2027 season</a></div></div></div>`, 'blue');

  const next = ev.nextInSeries;
  const closing = past
    ? `${next ? `<p class="eyebrow">Next ${esc(ev.series.name)}</p><h2 class="display h1">Catch the <em class="acc lime">next one</em></h2><p class="lede">${esc(next.title)}: ${esc(next.when.date)}.</p><div class="hero-btns center"><a class="btn btn-blue" href="${b}${next.path}">See ${esc(next.title)} <span class="arr" aria-hidden="true">→</span></a></div>` : `<h2 class="display h1">Get the <em class="acc lime">next date</em> first</h2>`}`
    : `<p class="eyebrow">${esc(ev.when.short)} · ${esc(ev.whereShort)}</p><h2 class="display h1">See you <em class="acc lime">there</em></h2>${t ? `<div class="hero-btns center">${btn}</div>` : ''}`;

  const heroImg = ev.artwork.isFlyer ? `<figure class="evp-art"><img src="${b}${esc(ev.artwork.src)}" alt="${esc(ev.artwork.alt)}" width="540" height="720"></figure>` : `<figure class="evp-art is-photo"><img src="${b}${esc(ev.artwork.src)}" alt="${esc(ev.artwork.alt)}"></figure>`;

  return `${headHtml({ b, title: `${ev.title} · ${ev.when.short} · 510 Society`, desc, canonical, image: img, imageAlt: ev.artwork.alt, jsonld })}
<body class="evp ${past ? 'is-past' : ''}" style="--sc:${ev.series.color}">
${navHtml(b, 'events')}
<main id="main" tabindex="-1">
<section class="evp-hero" aria-labelledby="evp-title">
  <div class="evp-hero-bg" style="background-image:url('${b}${esc(ev.heroPhoto)}')" aria-hidden="true"></div>
  <div class="wrap evp-hero-grid">
    <div class="evp-hero-copy">
      <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="${b}events.html">Events</a></li><li><a href="${b}${ev.path}" aria-current="page">${esc(ev.title)}</a></li></ol></nav>
      <p class="eyebrow">510 Society presents</p>
      <h1 class="display h1 evp-title" id="evp-title">${esc(ev.title)}</h1>
      ${ev.tagline ? `<p class="evp-tagline">${esc(ev.tagline)}</p>` : ''}
      ${statusTag(ev)}
      <dl class="evp-facts">
        <div><dt>Date</dt><dd>${esc(ev.when.date)}</dd></div>
        <div><dt>Time</dt><dd>${esc(ev.when.time)}</dd></div>
        <div><dt>Venue</dt><dd>${esc(ev.where)}</dd></div>
        <div><dt>Tickets</dt><dd>${past ? 'This event has ended' : canceled ? 'Canceled' : `${esc(ev.price.text)} · ${esc(ev.status.label)}`}</dd></div>
      </dl>
      <div class="hero-btns">${past ? `<a class="btn btn-blue" href="#recap">See the recap <span class="arr" aria-hidden="true">→</span></a>` : btn}${!past && !canceled && ev.tiers.length ? '<a class="tlink" href="#tickets">See ticket options</a>' : ''}${!past && !canceled ? `<a class="tlink" href="event.ics" download>Add to calendar<span class="sr-only"> (downloads a calendar file)</span></a>` : ''}</div>
      ${t && !past ? '<p class="fine on-dark">Tickets are sold securely on SweatPals.</p>' : ''}
    </div>
    ${heroImg}
  </div>
</section>
${notice ? `<div class="wrap">${notice}</div>` : ''}
${toc.length > 2 ? `<nav class="evp-toc wrap" aria-label="On this page"><ul>${toc.map(([id, title]) => `<li><a href="#${id}">${title.replace(/<[^>]+>/g, '')}</a></li>`).join('')}</ul></nav>` : ''}
${sections.join('\n')}
<section class="evp-sec evp-list" aria-labelledby="list-h"><div class="wrap">${listSignup({ b, config, source: ev.title, heading: past ? 'Never miss another one' : 'Get on the list', lede: past ? `Hear about the next ${ev.series.name} before anyone else.` : 'Presales, new dates and recaps go to the list first.' })}</div></section>
<section class="cta"><div class="bg" style="background-image:url('${b}${esc(ev.heroPhoto)}')" aria-hidden="true"></div><div class="wrap">${closing}</div></section>
</main>
${t && !past ? `<aside class="ticket-bar" aria-label="Tickets for ${esc(ev.title)}" data-ticket-bar hidden><div class="tb-in"><p class="tb-t"><span class="tb-name">${esc(ev.title)}</span><span class="tb-meta">${esc(ev.when.short)} · ${esc(ev.price.short)} · ${esc(ev.status.short || ev.status.label)}</span></p>${ext(t.href, `${esc(t.label)} <span class="arr" aria-hidden="true">→</span>`, `btn ${t.primary ? 'btn-blue' : 'btn-glass'} btn-sm`)}</div></aside>` : ''}
${footerHtml(b, config)}
<script src="${b}site.js"></script>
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
<script src="${b}site.js"></script>
</body>
</html>
`;
}

export function icsFile(ev, config) {
  const d = (x) => new Date(x).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const fold = (s) => String(s).replace(/[,;\\]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//510 Society//Events//EN', 'BEGIN:VEVENT', `UID:${ev.key}@510society`, `DTSTAMP:${d(ev.updatedAt || ev.start)}`, `DTSTART:${d(ev.start)}`, `DTEND:${d(ev.end || new Date(new Date(ev.start).getTime() + 3 * 3600e3))}`, `SUMMARY:${fold(ev.title + ' · 510 Society')}`, `LOCATION:${fold(ev.venue.announced ? ev.where : ev.venue.city || 'Bay Area')}`, `DESCRIPTION:${fold(`Tickets: ${ev.url}\nDetails: ${config.siteUrl}${ev.path}`)}`, `URL:${config.siteUrl}${ev.path}`, ev.status.code === 'canceled' ? 'STATUS:CANCELLED' : 'STATUS:CONFIRMED', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
