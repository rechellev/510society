// Turns synced SweatPals records + the 510 team's files into the site's event model.
import { editionSlug, slugify, titleCase, textToHtml, money, ymd, longDate, shortDate, monthDay, time, timeRange, dateRange, esc, stripEmoji, decodeEntities } from './util.mjs';
import { parseLink } from './sweatpals.mjs';

// Event properties, matched to the 510 Society 2027 board in the Studio (rechellev/social, src/yearseed.js).
// Colors are the Studio's. `cat` drives the Events page filter.
export const SERIES = [
  { re: /henny|tenny|black joy|510 day|culture/i, name: 'Henny & Tenny', color: '#D92F26', ball: 'b-henny.png', photo: 'x-henny-ball.jpg', cat: 'Culture', blurb: "Tennis, music, and culture, timed to Oakland's Black Joy Parade and Juneteenth." },
  { re: /pickle/i, name: 'Pickle & Palomas', color: '#F08A3C', ball: 'b-pickle.png', photo: 'pickle-pink-rail.jpg', cat: 'Racquet', blurb: 'Pickleball for every level, a Paloma bar, and a vendor market. Easy to pick up, impossible to leave.' },
  { re: /canvas|cabernet|paint/i, name: 'Canvas & Cabernet', color: '#7B3FF2', ball: 'b-tennis.png', photo: 'g-canvas.jpg', cat: 'Socials', blurb: 'Mats swapped for paintbrushes and wine glasses. A sip-and-paint with a DJ and 510 energy.' },
  { re: /santa|holiday/i, name: 'Holiday', color: '#D8CFD6', ball: 'b-tennis.png', photo: 'g-marquee.jpg', cat: 'Socials', blurb: 'Holiday socials to close out the year.' },
  { re: /wellness weekend/i, name: 'Wellness Weekend', color: '#F2C230', text: '#6E5200', ball: 'b-pilates.png', photo: 'pilates-room.jpg', cat: 'Movement', blurb: 'Three days to move, recover and connect.' },
  { re: /pilates|prosecco|wellness/i, name: 'Pilates & Prosecco', color: '#F28DB2', ball: 'b-pilates.png', photo: 'pilates-room.jpg', cat: 'Movement', blurb: 'Mat Pilates with a live DJ, then bubbles and conversation. Our most shared format, and it fills up fast.' },
  { re: /tennis|courtside|tees|us open/i, name: 'Tennis & Tequila', color: '#BEDD20', ball: 'b-tennis.png', photo: 'tennis-friends.jpg', cat: 'Racquet', blurb: 'Rotating court games for every level, a full bar, a DJ, and the best-dressed crowd in the Bay.' },
  { re: /yoga/i, name: 'Trap Yoga', color: '#61C5F4', ball: 'b-yoga.png', photo: 'ty-overhead.jpg', cat: 'Movement', blurb: 'Real flow set to trap and R&B with Bay Fit Co., then a social so you can meet the mat next to you.' },
  { re: /./, name: '510 Originals', color: '#E2B26E', ball: 'b-tennis.png', photo: 'g-marquee.jpg', cat: 'Socials', blurb: 'Sweat first, sip second. Every 510 event is beginner friendly and made for meeting new people.' },
];

// Pick readable ink for a campaign color; darken the color if neither ink reaches 4.5:1.
const lum = (hex) => { const n = hex.replace('#', ''); const c = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const darken = (hex, f) => '#' + [0, 2, 4].map((i) => Math.round(parseInt(hex.replace('#', '').slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
export const readable = (color, ink) => {
  if (ink) return { color, ink };
  let c = color;
  for (let i = 0; i < 12; i++) {
    if (ratio(c, '#1B1B19') >= 7) return { color: c, ink: '#1B1B19' };
    if (ratio(c, '#FFFFFF') >= 6.2) return { color: c, ink: '#FFFFFF' };
    c = darken(c, 0.92);
  }
  return { color: c, ink: '#FFFFFF' };
};
export const textOn = (color, bg = '#F5F0E6') => { let c = color; for (let i = 0; i < 20 && ratio(c, bg) < 4.6; i++) c = darken(c, 0.9); return c; };

// The five ball marks. An event wears the ball whose colour its flyer hints at.
export const BALLS = [
  { ball: 'b-tennis.png', color: '#BEDD20' }, { ball: 'b-pickle.png', color: '#F08A3C' },
  { ball: 'b-pilates.png', color: '#F28DB2' }, { ball: 'b-yoga.png', color: '#61C5F4' }, { ball: 'b-henny.png', color: '#D92F26' },
];
const hsl = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; const l = (mx + mn) / 2; const sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0; return [h, sat, l]; };
export const ballFor = (hex, fallback) => {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return fallback;
  const [h, sat] = hsl(hex); if (sat < 0.18) return fallback;
  let best = BALLS[0], bd = 999;
  for (const x of BALLS) { const bh = hsl(x.color)[0]; const dd = Math.min(Math.abs(h - bh), 360 - Math.abs(h - bh)); if (dd < bd) { bd = dd; best = x; } }
  return best;
};

export const seriesOf = (title) => SERIES.find((s) => s.re.test(title || ''));

// The price a tier is selling at right now (a timed offer if one is running).
export const priceAt = (tier, at) => {
  const t = new Date(at).getTime();
  const o = (tier.offers || []).find((x) => new Date(x.start).getTime() <= t && t < new Date(x.end).getTime());
  return o ? { price: o.price, label: o.name } : { price: tier.price, label: '' };
};

// Every price window from sales start to the event, with the base price filling the gaps.
export const priceSchedule = (tier, salesStart, eventStart, now) => {
  const from = new Date(Math.max(new Date(salesStart || now).getTime(), new Date(now).getTime()));
  const until = new Date(eventStart);
  const offers = (tier.offers || []).filter((o) => new Date(o.end) > from).sort((a, b) => new Date(a.start) - new Date(b.start));
  const rows = [];
  let cursor = from;
  for (const o of offers) {
    const s = new Date(o.start), e = new Date(o.end);
    if (s > cursor) rows.push({ name: 'Regular price', price: tier.price, start: cursor.toISOString(), end: s.toISOString(), regular: true });
    rows.push({ name: titleCase(o.name), price: o.price, start: (s > cursor ? s : cursor).toISOString(), end: e.toISOString() });
    cursor = e;
  }
  if (cursor < until) rows.push({ name: offers.length ? 'Regular price' : tier.name, price: tier.price, start: cursor.toISOString(), end: until.toISOString(), regular: true });
  return rows.filter((r) => new Date(r.end) > new Date(r.start));
};

export function statusOf(ev, now) {
  const t = new Date(now).getTime();
  const ended = new Date(ev.end || ev.start).getTime() <= t;
  if (ev.state === 'withdrawn') return { code: 'withdrawn', label: 'No longer listed' };
  if (ev.eventStatus === 'canceled') return { code: 'canceled', label: 'Canceled' };
  if (ev.notPublic && !(new Date(ev.end || ev.start).getTime() <= t)) return { code: 'soon', label: 'Tickets open soon', short: 'Tickets soon' };
  if (ended) return { code: 'past', label: 'Past event' };
  if (ev.eventStatus === 'postponed') return { code: 'postponed', label: 'Postponed' };
  const soldOut = ev.availability === 'sold-out' || (ev.capacity && ev.going >= ev.capacity);
  if (soldOut) return { code: 'sold-out', label: ev.waitlist ? 'Sold out · Waitlist open' : 'Sold out' };
  if (ev.salesStart && new Date(ev.salesStart).getTime() > t) return { code: 'presale', label: `On sale ${shortDate(ev.salesStart)}, ${time(ev.salesStart)} PT`, short: `On sale ${monthDay(ev.salesStart)}` };
  if (ev.availability === 'limited' || (ev.capacity && ev.going / ev.capacity >= 0.8)) return { code: 'limited', label: 'Selling fast', short: 'Selling fast' };
  return { code: 'on-sale', label: 'On sale' };
}

export function ticketOf(ev, status) {
  const listing = ev.url;
  switch (status.code) {
    case 'on-sale': case 'limited': return { href: `${listing}/checkout`, label: 'Get tickets', primary: true, checkout: true };
    case 'presale': return { href: listing, label: ev.presaleList ? 'Get presale access' : 'Get notified', primary: true };
    case 'sold-out': return ev.waitlist ? { href: listing, label: 'Join the waitlist', primary: true } : { href: '#list', label: 'Join the waitlist', primary: true, waitlist: true };
    case 'postponed': return { href: listing, label: 'See the update on SweatPals', primary: false };
    case 'soon': return { href: 'https://sweatpals.com/510society_', label: 'Follow on SweatPals', primary: true, soon: true };
    default: return null;
  }
}

export function priceOf(ev, now) {
  const tiers = ev.tiers || [];
  if (!ev.isPaid) return { text: 'Free', short: 'Free' };
  const prices = tiers.map((t) => t.price).filter((p) => p != null);
  if (!prices.length || prices.every((p) => p === 0)) return { text: 'See pricing on SweatPals', short: 'Pricing on SweatPals', tbd: true };
  const at = ev.salesStart && new Date(ev.salesStart) > new Date(now) ? ev.salesStart : now;
  const current = tiers.map((t) => ({ tier: t, ...priceAt(t, at) })).filter((x) => x.price > 0);
  const min = current.reduce((a, b) => (b.price < a.price ? b : a), current[0]);
  const from = current.length > 1 ? 'From ' : '';
  const launch = at !== now;
  const label = min.label ? ` ${titleCase(min.label).toLowerCase().replace(/^24-hour/, '24-hour')}` : '';
  return {
    text: `${from}${money(min.price)}${label ? (launch ? ` at launch (${titleCase(min.label).toLowerCase()})` : ` (${titleCase(min.label).toLowerCase()})`) : ''}`,
    short: `${from}${money(min.price)}`,
    amount: min.price,
  };
}

const mergeSponsors = (...lists) => {
  const out = [];
  for (const list of lists) for (const s of list || []) {
    if (!s || !s.name) continue;
    const hit = out.find((x) => x.name.toLowerCase().includes((s.match || s.name).toLowerCase()) || (s.match && x.name.toLowerCase().includes(s.match.toLowerCase())));
    if (hit && s.match !== undefined) Object.assign(hit, { name: s.name || hit.name, what: s.what || hit.what, url: s.url || hit.url });
    else if (!hit) out.push({ name: s.name, what: s.what || '', url: s.url || null });
  }
  return out.map((s) => ({ ...s, what: cleanWhat(s.what, s.name) }));
};
// "🎀 PINK MATS SPONSORED BY JOSSY’S TOUCH! 💗\n\nA San Rafael..." -> "Pink mats"
const cleanWhat = (txt, name) => {
  const first = stripEmoji(decodeEntities(String(txt || ''))).split('\n').map((l) => l.trim()).find(Boolean) || '';
  let h = first.replace(/[!.]+$/, '').trim();
  if (!h || h.length > 80) return '';
  if (h === h.toUpperCase()) h = h.charAt(0) + h.slice(1).toLowerCase();
  return h.replace(/\s*sponsored by .*$/i, '').replace(/\bvip\b/gi, 'VIP').replace(/\bbgcc\b/gi, 'BGCC').trim();
};

const defaultFaq = (ev, config) => {
  const q = [];
  q.push({ q: 'Do I need experience?', a: 'No. Every 510 format is beginner friendly, and instructors guide every level.' });
  q.push({ q: 'Can I come solo?', a: 'Yes. Plenty of guests come on their own. Come solo, leave with a crew.' });
  if (/21\+/.test(ev.description || '')) q.push({ q: 'Is there an age requirement?', a: 'Yes, this is a 21+ event.' });
  if (ev.refundPolicy === 'no-refunds') q.push({ q: 'Can I get a refund?', a: 'Tickets are non-refundable, per this event’s SweatPals listing.' });
  q.push({ q: 'I need an accommodation. Who do I contact?', a: `Email ${config.accommodationsEmail} before the event and tell us what would help. We will reply with what we can arrange.`, email: config.accommodationsEmail });
  return q;
};

const summarize = (txt, n = 200) => {
  const t = stripEmoji(decodeEntities(String(txt || ''))).replace(/\s*[—–]\s*/g, ', ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  return cut.slice(0, Math.max(cut.lastIndexOf('. ') + 1, cut.lastIndexOf(' '))).trim() + (cut.lastIndexOf('. ') > 60 ? '' : '…');
};

export function buildModel({ store, team, slugs, notes, alts, config, now, flyerColors = {} }) {
  const registry = { ...slugs };
  const records = Object.values(store.events || {});
  const used = new Set(Object.values(registry));
  const teamBySlug = { ...team };

  // Match the team's files to SweatPals records (by id, then link alias + date, then alias alone if unique).
  const teamFor = new Map();
  for (const [slug, t] of Object.entries(teamBySlug)) {
    const link = t.sweatpals && parseLink(t.sweatpals);
    let rec = t.sweatpalsId && records.find((r) => r.id === t.sweatpalsId);
    if (!rec && link) rec = records.find((r) => r.alias === link.alias && link.date && r.date === link.date);
    if (!rec && link) { const same = records.filter((r) => r.alias === link.alias); if (same.length === 1) rec = same[0]; }
    if (rec) teamFor.set(rec.key, { slug, ...t });
  }

  const events = [];
  for (const rec of records) {
    let t = teamFor.get(rec.key) || {};
    let slug = t.slug || registry[rec.key];
    if (!t.slug && slug && teamBySlug[slug] && ![...teamFor.values()].some((x) => x.slug === slug)) t = { slug, ...teamBySlug[slug] };
    if (!slug) {
      slug = editionSlug(titleCase(stripEmoji(rec.title)), rec.start);
      if (used.has(slug)) slug = `${slug}-${ymd(rec.start).slice(8)}`;
      let n = 2; const base = slug; while (used.has(slug)) slug = `${base}-${n++}`;
    }
    registry[rec.key] = slug; used.add(slug);

    const title = t.title || titleCase(stripEmoji(rec.title)).replace(/\s+@\s+/, ' at ');
    const series = (t.series && SERIES.find((s) => s.name === t.series)) || seriesOf(title);
    const status = statusOf(rec, now);
    const merged = {
      ...rec,
      slug,
      path: `events/${slug}/`,
      title,
      series,
      tagline: t.tagline || '',
      status,
      phase: status.code === 'past' || (status.code === 'canceled' && new Date(rec.end || rec.start) <= new Date(now)) ? 'past' : 'upcoming',
      public: rec.state !== 'withdrawn' && !t.hide,
      artwork: {
        src: t.artwork?.src || (rec.imageId ? `${rec.imageId}.webp` : series.photo),
        alt: t.artwork?.alt || (rec.imageId ? `${title} event flyer` : alts[series.photo] || ''),
        isFlyer: !t.artwork?.src && !!rec.imageId,
      },
      heroPhoto: t.heroPhoto || series.photo,
      campaign: {
        image: t.campaign?.image || null, alt: t.campaign?.alt || '', position: t.campaign?.position || '50% 50%',
        ...readable(t.campaign?.color || (typeof t.accent === 'string' ? t.accent : t.accent?.color) || (rec.imageId && flyerColors[`${rec.imageId}.webp`]) || series.color, t.campaign?.ink), text: t.campaign?.text || textOn(t.campaign?.color || (typeof t.accent === 'string' ? t.accent : t.accent?.color) || (rec.imageId && flyerColors[`${rec.imageId}.webp`]) || series.color), tint: t.campaign?.tint ?? false,
        band: t.campaign?.band || null, crops: (t.campaign?.crops || []).map((src) => (typeof src === 'string' ? { src, alt: alts[src] || '' } : src)), cropsNote: t.campaign?.cropsNote || '',
      },
      descriptionHtml: t.about ? textToHtml(t.about) : textToHtml(rec.description),
      summary: t.summary || summarize(t.about || rec.description) || `New ${series.name} date. ${series.blurb}`,
      venue: { ...rec.venue, ...(t.venue || {}) },
      access: t.access || null,
      tiers: (rec.tiers || []).map((tier) => ({ ...tier, includes: t.tiers?.[tier.name]?.includes || null, note: t.tiers?.[tier.name]?.note || '' })),
      schedule: t.schedule || [],
      navLabel: t.navLabel || '', program: Array.isArray(t.program) ? t.program : [], heroImage: t.heroImage || '',
      lineup: [
        ...(rec.instructor ? [{ role: 'Instructor', name: rec.instructor.name }] : []),
        ...(rec.leaders || []).map((l) => ({ role: 'Host', name: l.name })),
        ...(t.lineup || []),
      ],
      sponsors: mergeSponsors(rec.sponsors, notes[rec.date], t.sponsors),
      faq: [...defaultFaq(rec, config).filter((d) => !(t.faq || []).some((x) => x.q === d.q)), ...(t.faq || [])],
      recap: t.recap ? { ...t.recap, photos: (t.recap.photos || []).map((p) => (typeof p === 'string' ? { src: p, alt: alts[p] || '' } : p)) } : null,
      banner: t.banner || null,
      checkout: { embed: t.checkout?.embed ?? config.checkoutEmbedDefault ?? false, embedSrc: t.checkout?.embedSrc || '', crop: t.checkout?.crop || null, waitlistTier: t.checkout?.waitlistTier || '' },
      team: t,
    };
    merged.ticket = ticketOf(merged, status);
    merged.price = priceOf(merged, now);
    const multi = rec.end && ymd(rec.start) !== ymd(rec.end);
    merged.when = { date: dateRange(rec.start, rec.end), time: timeRange(rec.start, rec.end), short: shortDate(rec.start), long: longDate(rec.start), card: multi ? `${shortDate(rec.start)} to ${shortDate(rec.end)}` : `${shortDate(rec.start)} · ${timeRange(rec.start, rec.end)}` };
    merged.where = merged.venue.announced
      ? [merged.venue.name, merged.venue.address].filter(Boolean).join(', ')
      : `${merged.venue.city || 'Bay Area'}. Exact location announced closer to the date.`;
    if (t.accent) { const ac = typeof t.accent === 'string' ? { color: t.accent } : t.accent; merged.accent = { color: ac.color, ball: ac.ball || ballFor(ac.color, { ball: merged.series.ball }).ball }; } else
    { const hint = (rec.imageId && flyerColors[`${rec.imageId}.webp`]) || t.campaign?.color || null; const sb = BALLS.find((x) => x.ball === merged.series.ball) || BALLS[0]; merged.accent = hint ? ballFor(hint, { ball: merged.series.ball, color: merged.series.color }) : { ball: merged.series.ball, color: sb.ball === merged.series.ball ? merged.series.color : merged.series.color }; }
    merged.whereShort = merged.venue.announced ? (merged.venue.name || merged.venue.address.split(',')[0]) + (merged.venue.city ? `, ${merged.venue.city}` : '') : `${merged.venue.city || 'Bay Area'} · location TBA`;
    events.push(merged);
  }

  // Next edition of the same series, for "what's next" links on recaps.
  const upcoming = events.filter((e) => e.public && e.phase === 'upcoming' && e.state === 'listed').sort((a, b) => new Date(a.start) - new Date(b.start));
  const past = events.filter((e) => e.public && e.phase === 'past').sort((a, b) => new Date(b.start) - new Date(a.start));
  for (const e of events) e.nextInSeries = upcoming.find((u) => u.series.name === e.series.name && u.key !== e.key) || null;

  return { events, upcoming, past, withdrawn: events.filter((e) => !e.public), registry };
}
