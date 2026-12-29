// Publishing lifecycle, end to end through the real sync and build code, against a fake SweatPals.
//   node --test tests/lifecycle.test.mjs
// Each step changes only the fake SweatPals data, then runs sync + build, then reads the generated site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, cp, readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sync } from '../scripts/sync-events.mjs';
import { build } from '../scripts/build.mjs';

const REPO = new URL('..', import.meta.url).pathname;
const HOST_ID = 'host-510';
const PUBLIC = 'public-privacy';

// A minimal SweatPals: host lookup, event search and public event pages with JSON-LD.
function fakeSweatPals(state) {
  return async (url, opts = {}) => {
    const u = String(url);
    const json = (b, status = 200) => ({ ok: status < 400, status, json: async () => b, text: async () => JSON.stringify(b), url: u });
    if (u.includes('/users/username/')) return json({ id: HOST_ID, userName: '510society_', fullName: '510 Society', followersCount: 1300, eventsCount: 20, attendeesCount: 1800 });
    if (u.includes('/events/public/search')) {
      const body = JSON.parse(opts.body);
      const from = new Date(body.periodFrom), to = new Date(body.periodTo);
      return json(state.events.filter((e) => state.listed.has(e.id) && new Date(body.filterByEndDate ? e.instanceEndDate : e.instanceEndDate) >= from && new Date(e.instance) <= to));
    }
    const page = u.match(/sweatpals\.com\/(event|retreat|class)\/([^/]+)\/(\d{4}-\d{2}-\d{2})/);
    if (page) {
      const e = state.events.find((x) => x.alias === page[2]);
      if (!e || state.deleted.has(e.id)) return { ok: false, status: 404, text: async () => 'Not found', url: u };
      const ld = { '@context': 'https://schema.org', '@type': 'Event', name: e.name, url: u, startDate: e.instance, endDate: e.instanceEndDate, eventStatus: `https://schema.org/${state.canceled.has(e.id) ? 'EventCancelled' : 'EventScheduled'}`, location: { '@type': 'Place', name: e.addressName }, offers: { '@type': 'Offer', price: '40.00', priceCurrency: 'USD', availability: `https://schema.org/${state.soldOut.has(e.id) ? 'SoldOut' : 'InStock'}` } };
      return { ok: true, status: 200, url: u, text: async () => `<html><script type="application/ld+json">${JSON.stringify(ld)}</script></html>` };
    }
    if (u.includes('edge.sweatpals.com')) return { ok: false, status: 404 };
    throw new Error('unexpected fetch ' + u);
  };
}

const apiEvent = (over = {}) => ({
  id: 'evt-1', alias: 'pilates-prosecco-test', name: 'Pilates & Prosecco', eventType: 'EVENT', isSingleEvent: true,
  instance: '2027-02-13T19:00:00.000Z', instanceEndDate: '2027-02-13T22:00:00.000Z', shortLocalInstance: '2027-02-13',
  addressName: '2342 Valdez Street, Oakland, California', city: { name: 'Oakland' }, avatarId: null,
  description: 'A 45-minute mat Pilates class, then Prosecco.', participantsCount: 10, isPaid: true, publishingState: 'published', privacyId: PUBLIC,
  prices: [{ tierName: 'General Admission', priceAmount: 4000, currency: 'usd', order: 0, tierTimeOffers: [] }], additionalData: {}, eventSponsors: [], ...over,
});

async function sandbox() {
  const dir = await mkdtemp(join(tmpdir(), '510-'));
  for (const f of ['index.html', 'events.html', 'about.html', 'partners.html']) await cp(REPO + f, join(dir, f));
  await mkdir(join(dir, 'data/events'), { recursive: true });
  for (const f of ['photo-alt.json', 'roadmap-2027.json', 'partner-notes.json']) await cp(REPO + 'data/' + f, join(dir, 'data', f));
  await writeFile(join(dir, 'data/config.json'), JSON.stringify({ sweatpalsHost: '510society_', publicPrivacyIds: [PUBLIC], siteUrl: 'https://example.test/', accommodationsEmail: 'hi@example.test', joinUrl: 'https://sweatpals.com/host/510society_' }));
  return dir + '/';
}
const run = async (root, state, now) => {
  const quiet = () => {};
  await sync({ fetchImpl: fakeSweatPals(state), now: new Date(now), root, log: quiet, downloadImages: false });
  return build({ root, now: new Date(now), log: quiet });
};
const read = (root, p) => readFile(root + p, 'utf8');
const count = (html, s) => html.split(s).length - 1;

test('one public SweatPals event becomes one page and shows on Home and Events', async () => {
  const root = await sandbox();
  const state = { events: [apiEvent()], listed: new Set(['evt-1']), canceled: new Set(), soldOut: new Set(), deleted: new Set() };
  await run(root, state, '2027-01-20T12:00:00Z');
  const slug = 'pilates-and-prosecco-february-2027';
  const page = await read(root, `events/${slug}/index.html`);
  assert.match(page, /You.re invited|510 Society presents/);
  assert.match(page, /Saturday, February 13, 2027/);
  assert.match(page, /2342 Valdez Street/);
  assert.match(page, /pilates-prosecco-test\/2027-02-13\/checkout/, 'ticket button goes to this edition’s checkout');
  const home = await read(root, 'index.html'), events = await read(root, 'events.html');
  assert.equal(count(home, `events/${slug}/`) > 0, true, 'Home links the page');
  assert.equal(count(events, `href="events/${slug}/"`) > 0, true, 'Events links the page');
  assert.match(home, /data-next-slot>[\s\S]*Pilates &amp; Prosecco/, 'featured as next event on Home');
});

test('changing date or venue on SweatPals updates the page, Home and Events; URL stays the same', async () => {
  const root = await sandbox();
  const state = { events: [apiEvent()], listed: new Set(['evt-1']), canceled: new Set(), soldOut: new Set(), deleted: new Set() };
  await run(root, state, '2027-01-20T12:00:00Z');
  state.events[0] = apiEvent({ instance: '2027-02-20T19:00:00.000Z', instanceEndDate: '2027-02-20T22:00:00.000Z', shortLocalInstance: '2027-02-20', addressName: 'Harbor Bay Club, 200 Packet Landing Rd, Alameda, CA' });
  await run(root, state, '2027-01-21T12:00:00Z');
  const slug = 'pilates-and-prosecco-february-2027';
  const page = await read(root, `events/${slug}/index.html`), home = await read(root, 'index.html'), events = await read(root, 'events.html');
  for (const html of [page, home, events]) {
    assert.match(html, /Harbor Bay Club/);
    assert.doesNotMatch(html, /Feb 13/);
  }
  assert.match(page, /Saturday, February 20, 2027/);
  const slugs = JSON.parse(await read(root, 'data/slugs.json'));
  assert.deepEqual(Object.values(slugs), [slug], 'still one URL');
});

test('repeated syncs create no duplicates and no churn', async () => {
  const root = await sandbox();
  const state = { events: [apiEvent()], listed: new Set(['evt-1']), canceled: new Set(), soldOut: new Set(), deleted: new Set() };
  await run(root, state, '2027-01-20T12:00:00Z');
  const before = await read(root, 'data/sweatpals.json');
  for (let i = 0; i < 3; i++) await run(root, state, '2027-01-20T13:00:00Z');
  assert.equal(await read(root, 'data/sweatpals.json'), before, 'unchanged data file');
  const dirs = (await readdir(root + 'events', { withFileTypes: true })).filter((d) => d.isDirectory());
  assert.equal(dirs.length, 1);
  const events = await read(root, 'events.html');
  assert.equal(count(events, 'class="ev-card'), 1);
});

test('sold out and canceled show the right status where SweatPals supplies it', async () => {
  const root = await sandbox();
  const state = { events: [apiEvent()], listed: new Set(['evt-1']), canceled: new Set(), soldOut: new Set(['evt-1']), deleted: new Set() };
  await run(root, state, '2027-01-20T12:00:00Z');
  let page = await read(root, 'events/pilates-and-prosecco-february-2027/index.html');
  assert.match(page, /Sold out/);
  assert.doesNotMatch(page, /\/checkout"/, 'no checkout button when sold out');
  state.soldOut.clear(); state.canceled.add('evt-1'); state.listed.delete('evt-1'); // canceled editions may drop out of the listing
  await run(root, state, '2027-01-21T12:00:00Z');
  page = await read(root, 'events/pilates-and-prosecco-february-2027/index.html');
  assert.match(page, /This event is canceled/);
  const events = await read(root, 'events.html');
  assert.match(events, /Canceled/);
});

test('drafts, private and unlisted editions stay off the site', async () => {
  const root = await sandbox();
  const state = {
    events: [apiEvent(), apiEvent({ id: 'draft', alias: 'draft-one', name: 'Secret Draft', publishingState: 'draft' }), apiEvent({ id: 'priv', alias: 'private-one', name: 'Private Party', privacyId: 'private-privacy' })],
    listed: new Set(['evt-1', 'draft', 'priv']), canceled: new Set(), soldOut: new Set(), deleted: new Set(),
  };
  await run(root, state, '2027-01-20T12:00:00Z');
  const all = (await read(root, 'index.html')) + (await read(root, 'events.html')) + (await read(root, 'events.json'));
  assert.doesNotMatch(all, /Secret Draft|Private Party/);
  // made unlisted later: comes off the site
  state.listed.delete('evt-1');
  await run(root, state, '2027-01-21T12:00:00Z');
  assert.doesNotMatch(await read(root, 'events.html'), /class="ev-card/);
  assert.match(await read(root, 'events/pilates-and-prosecco-february-2027/index.html'), /no longer listed/);
});

test('after the event: off upcoming lists, same URL becomes the recap', async () => {
  const root = await sandbox();
  const state = { events: [apiEvent()], listed: new Set(['evt-1']), canceled: new Set(), soldOut: new Set(), deleted: new Set() };
  await run(root, state, '2027-01-20T12:00:00Z');
  await writeFile(root + 'data/events/pilates-and-prosecco-february-2027.json', JSON.stringify({ sweatpals: 'https://sweatpals.com/event/pilates-prosecco-test/2027-02-13', recap: { summary: 'A full room in Oakland.', photos: ['pk-crowd.jpg'] } }));
  await run(root, state, '2027-02-14T12:00:00Z');
  const page = await read(root, 'events/pilates-and-prosecco-february-2027/index.html');
  assert.match(page, /The (<em>)?recap/);
  assert.match(page, /A full room in Oakland/);
  const home = await read(root, 'index.html'), events = await read(root, 'events.html');
  assert.doesNotMatch(home, /data-next-slot>[\s\S]*Pilates &amp; Prosecco[\s\S]*<\/article>\s*<\/div>/);
  assert.equal(count(events, 'class="ev-card'), 0, 'not in upcoming');
  assert.match(events, /class="album-rail"[\s\S]*pilates-and-prosecco-february-2027/, 'in the past events strip');
});

test('team edits in data/events survive every sync', async () => {
  const root = await sandbox();
  const state = { events: [apiEvent()], listed: new Set(['evt-1']), canceled: new Set(), soldOut: new Set(), deleted: new Set() };
  const team = { sweatpals: 'https://sweatpals.com/event/pilates-prosecco-test/2027-02-13', tagline: 'Pour Into Yourself', schedule: [{ time: '11:00 AM', item: 'Check-in' }], faq: [{ q: 'Is parking free?', a: 'Yes, in the lot.' }] };
  await writeFile(root + 'data/events/pilates-and-prosecco-february-2027.json', JSON.stringify(team));
  await run(root, state, '2027-01-20T12:00:00Z');
  state.events[0] = apiEvent({ name: 'Pilates & Prosecco', description: 'Updated on SweatPals.' });
  await run(root, state, '2027-01-21T12:00:00Z');
  assert.deepEqual(JSON.parse(await read(root, 'data/events/pilates-and-prosecco-february-2027.json')), team);
  const page = await read(root, 'events/pilates-and-prosecco-february-2027/index.html');
  assert.match(page, /Pour Into Yourself/); assert.match(page, /Check-in/); assert.match(page, /Is parking free/); assert.match(page, /Updated on SweatPals/);
});

test('fallback: if the SweatPals listing is down, a link in data/events still publishes the edition', async () => {
  const root = await sandbox();
  const state = { events: [apiEvent()], listed: new Set(['evt-1']), canceled: new Set(), soldOut: new Set(), deleted: new Set() };
  await writeFile(root + 'data/events/pilates-and-prosecco-february-2027.json', JSON.stringify({ sweatpals: 'https://sweatpals.com/event/pilates-prosecco-test/2027-02-13' }));
  const down = fakeSweatPals(state);
  const fetchImpl = (url, opts) => (/users\/username|events\/public\/search/.test(url) ? Promise.reject(new Error('503')) : down(url, opts));
  await sync({ fetchImpl, now: new Date('2027-01-20T12:00:00Z'), root, log: () => {}, downloadImages: false });
  await build({ root, now: new Date('2027-01-20T12:00:00Z'), log: () => {} });
  const page = await read(root, 'events/pilates-and-prosecco-february-2027/index.html');
  assert.match(page, /February 13, 2027/);
  assert.match(await read(root, 'index.html'), /events\/pilates-and-prosecco-february-2027\//);
  assert.match(await read(root, 'events.html'), /events\/pilates-and-prosecco-february-2027\//);
});
