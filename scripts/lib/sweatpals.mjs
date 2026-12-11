// SweatPals source adapter.
//
// What SweatPals offers (checked Dec 2026, see docs/sweatpals-integration.md):
//   - No documented public REST API, feed or webhook for reading event listings.
//   - Zapier: ticket, member, order and check-in triggers only. No "event published/updated" trigger.
//   - Embeds: Schedule / Experience widgets that render published public events in an iframe.
//   - Every public event page carries schema.org Event JSON-LD (name, dates, place, status, offers).
//
// So this adapter reads two public, unauthenticated sources:
//   1. The host listing the SweatPals website itself uses (undocumented). Gives the full list of the
//      community's published events, ticket tiers, timed prices and sale start. Can change without notice.
//   2. Each public event page's JSON-LD (structured data published for search engines). Gives status
//      (scheduled, canceled, postponed) and availability (in stock, sold out).
// If (1) breaks, events still publish from links added in data/events/*.json via (2).
// No API key is used or stored anywhere.

export const API = 'https://ilove.sweatpals.com/api';
export const SITE = 'https://sweatpals.com';
export const EDGE = 'https://edge.sweatpals.com/api/files';

const KIND_PATH = { EVENT: 'event', CLASS: 'class', RETREAT: 'retreat' };
export const kindOf = (e) => String(e?.eventType?.name || e?.eventType || 'EVENT').toUpperCase();
export const listingUrl = (e) => `${SITE}/${KIND_PATH[kindOf(e)] || 'event'}/${e.alias}/${e.shortLocalInstance}`;

// https://sweatpals.com/event/pilates-prosecco-1e/2027-01-09[/checkout] -> { kind, alias, date }
export const parseLink = (url) => {
  try {
    const u = new URL(url);
    if (!/(^|\.)sweatpals\.com$/.test(u.hostname)) return null;
    const [kind, alias, date] = u.pathname.split('/').filter(Boolean);
    if (!['event', 'class', 'retreat'].includes(kind) || !alias) return null;
    return { kind: kind.toUpperCase(), alias, date: /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date : null };
  } catch { return null; }
};

const json = async (fetchImpl, url, body) => {
  const r = await fetchImpl(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
};

export async function fetchHost(username, fetchImpl = fetch) {
  return json(fetchImpl, `${API}/users/username/${encodeURIComponent(username)}?withEventsCount=true&withAttendeesCount=true`);
}

export async function searchEvents(hostId, { from, to, onePerEvent = false, byEnd = false, limit = 100 }, fetchImpl = fetch) {
  const res = await json(fetchImpl, `${API}/events/public/search`, {
    creatorsIds: [hostId], withUnverifiedEvents: true, periodFrom: from, periodTo: to, limit,
    ...(onePerEvent ? { oneInstancePerEvent: true } : {}), ...(byEnd ? { filterByEndDate: true } : {}),
  });
  return Array.isArray(res) ? res : res?.data || [];
}

// Reads the public event page and returns its schema.org Event JSON-LD, or { gone: true } on 404/410.
export async function fetchEventPage(url, fetchImpl = fetch) {
  const r = await fetchImpl(url, { redirect: 'follow', headers: { accept: 'text/html' } });
  if (r.status === 404 || r.status === 410) return { gone: true, status: r.status };
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const html = await r.text();
  const blocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return null; } }).filter(Boolean);
  const flat = blocks.flatMap((b) => (Array.isArray(b) ? b : b['@graph'] || [b]));
  const ld = flat.find((b) => /Event$/.test(String(b['@type'] || '')));
  return ld ? { ld, finalUrl: r.url || url } : { gone: !/sweatpals/i.test(html), noData: true, finalUrl: r.url || url };
}

const LD_STATUS = { EventScheduled: 'scheduled', EventCancelled: 'canceled', EventPostponed: 'postponed', EventRescheduled: 'rescheduled', EventMovedOnline: 'scheduled' };
const LD_AVAIL = { InStock: 'available', LimitedAvailability: 'limited', SoldOut: 'sold-out', OutOfStock: 'sold-out', PreOrder: 'presale', PreSale: 'presale', Discontinued: 'sold-out' };
const tail = (u) => String(u || '').split('/').pop();

export const statusFromLd = (ld) => {
  if (!ld) return {};
  const offers = [].concat(ld.offers || []);
  const avail = offers.map((o) => LD_AVAIL[tail(o.availability)]).filter(Boolean);
  return {
    eventStatus: LD_STATUS[tail(ld.eventStatus)] || 'scheduled',
    availability: avail.includes('available') || avail.includes('limited') ? (avail.includes('available') ? 'available' : 'limited') : avail[0] || null,
  };
};

const cleanText = (s) => String(s || '').replace(/\r/g, '').replace(/[\u{FE0F}\u{200D}]/gu, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const street = (s) => /^\d+[A-Za-z-]*\s/.test(String(s || '').split(',')[0].trim());
const CITIES = /(Oakland|Alameda|San Leandro|San Francisco|Berkeley|Emeryville|Richmond|Hayward|San Jose|Sunnyvale|Walnut Creek|South Lake Tahoe)/i;

// The address SweatPals stores is free text ("2342 Valdez Street, Oakland, California", "Oakland, CA").
export const parseVenue = (addressName = '', cityName = '') => {
  const parts = String(addressName).split(',').map((p) => p.trim()).filter(Boolean);
  const city = cityName || (String(addressName).match(CITIES) || [])[1] || '';
  const onlyCity = parts.length <= 2 && (!parts[0] || CITIES.test(parts[0]) || parts[0].toLowerCase() === city.toLowerCase());
  if (!parts.length || onlyCity) return { name: '', address: '', city, announced: false };
  const named = !street(parts[0]);
  return {
    name: named ? parts[0] : '',
    address: (named ? parts.slice(1) : parts).filter((p) => !/^(USA|United States)$/i.test(p)).join(', '),
    city,
    announced: true,
  };
};

// One SweatPals API event (+ optional JSON-LD) -> the site's event record.
export function normalizeApiEvent(e, ld) {
  const single = e.isSingleEvent !== false && !e.rrule;
  const key = single ? `sp:${e.id}` : `sp:${e.id}:${e.shortLocalInstance}`;
  const prices = (e.prices || []).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const st = statusFromLd(ld);
  const venue = parseVenue(e.addressName, e.city?.name);
  return {
    key,
    source: 'api',
    id: e.id,
    alias: e.alias,
    kind: kindOf(e),
    date: e.shortLocalInstance,
    url: listingUrl(e),
    title: e.name,
    start: e.instance || e.actualFrom || e.startDate,
    end: e.instanceEndDate || e.actualTo || e.endDate || null,
    tz: e.tzid || 'America/Los_Angeles',
    venue: { ...venue, raw: e.addressName || '', lat: e.addressLat ? Number(e.addressLat) : null, lng: e.addressLng ? Number(e.addressLng) : null },
    imageId: e.avatarId || null,
    imageAlt: '',
    gallery: (e.galleryFiles || []).filter((g) => g.type === 'image').map((g) => g.id),
    description: cleanText(e.description),
    subheader: cleanText(e.subHeaderMarkdown),
    fitness: e.fitnessType?.name || '',
    host: e.author?.userName || '',
    hostName: e.author?.fullName || '',
    going: e.participantsCount || 0,
    capacity: e.attendeesLimit || null,
    isPaid: !!e.isPaid,
    salesStart: e.additionalData?.ticketSalesStartUtcTimeIso || null,
    presaleList: !!e.additionalData?.preSaleListSettings?.enabled,
    waitlist: !!e.isWaitlistEnabled,
    refundPolicy: e.policyType || '',
    tiers: prices.map((p) => ({
      name: p.tierName || 'General Admission',
      description: cleanText(p.tierDescription),
      price: p.priceAmount ?? null,
      currency: (p.currency || 'usd').toUpperCase(),
      maxTickets: p.maxTickets ?? null,
      offers: (p.tierTimeOffers || []).map((o) => ({ name: o.name, price: o.priceAmount, start: o.startDate, end: o.endDate })).sort((a, b) => new Date(a.start) - new Date(b.start)),
    })),
    instructor: e.instructor ? { name: e.instructor.fullName || e.instructor.userName || '', handle: e.instructor.userName || '' } : null,
    leaders: (e.eventLeaders || []).map((l) => ({ name: l.user?.fullName || l.fullName || l.user?.userName || '', handle: l.user?.userName || l.userName || '' })).filter((l) => l.name),
    sponsors: (e.eventSponsors || []).map((s) => ({ name: s.sponsorName, what: s.sponsorDescription && s.sponsorDescription !== 'null' ? cleanText(s.sponsorDescription) : '', url: s.sponsorUrl || null })).filter((s) => s.name),
    publishingState: e.publishingState || 'published',
    privacyId: e.privacyId || null,
    eventStatus: st.eventStatus || (e.deletedAt ? 'canceled' : 'scheduled'),
    availability: st.availability || null,
    updatedAt: e.updatedAt || null,
  };
}

// A link-only edition (single-entry fallback): build the record from the public page's JSON-LD.
export function normalizeLdEvent(link, ld) {
  const p = parseLink(link) || {};
  const loc = ld.location || {};
  const addr = loc.address || {};
  const venue = parseVenue([loc.name, addr.streetAddress && addr.streetAddress !== loc.name ? addr.streetAddress : '', addr.addressLocality].filter(Boolean).join(', '), addr.addressLocality || '');
  const offers = [].concat(ld.offers || []);
  const st = statusFromLd(ld);
  const imageUrl = [].concat(ld.image || [])[0] || '';
  const imageId = (imageUrl.match(/files\/([0-9a-f-]{36})/) || [])[1] || null;
  return {
    key: `link:${p.alias}:${p.date || ''}`,
    source: 'page',
    id: null,
    alias: p.alias,
    kind: p.kind || 'EVENT',
    date: p.date,
    url: (ld.url || link).replace(/\/checkout$/, ''),
    title: ld.name,
    start: ld.startDate,
    end: ld.endDate || null,
    tz: 'America/Los_Angeles',
    venue: { ...venue, raw: loc.name || '', lat: loc.geo?.latitude ?? null, lng: loc.geo?.longitude ?? null },
    imageId,
    imageUrl: imageId ? null : imageUrl || null,
    imageAlt: '',
    gallery: [],
    description: cleanText(ld.description),
    subheader: '',
    fitness: '',
    host: '',
    hostName: ld.organizer?.name || '',
    going: 0,
    capacity: null,
    isPaid: offers.some((o) => Number(o.price) > 0),
    salesStart: null,
    presaleList: false,
    waitlist: false,
    refundPolicy: '',
    tiers: offers.map((o) => ({ name: o.name || 'General Admission', description: '', price: o.price != null ? Math.round(Number(o.price) * 100) : null, currency: o.priceCurrency || 'USD', maxTickets: null, offers: [] })),
    instructor: null,
    leaders: [],
    sponsors: [],
    publishingState: 'published',
    privacyId: null,
    eventStatus: st.eventStatus || 'scheduled',
    availability: st.availability || null,
    updatedAt: null,
  };
}
