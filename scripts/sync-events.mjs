// Sync 510 Society's public SweatPals events into data/sweatpals.json.
//
//   node scripts/sync-events.mjs            (then: node scripts/build.mjs)
//
// Runs hourly from .github/workflows/sync-events.yml. Reads only public, unauthenticated SweatPals
// pages (see scripts/lib/sweatpals.mjs for why), so there is no API key to store.
//
// Rules:
//   - One record per SweatPals edition, keyed by its SweatPals id, so repeated runs never duplicate.
//   - Only published, public editions are kept. Drafts, private and unlisted events never enter the file.
//   - An upcoming edition that disappears from SweatPals is re-checked on its public page: canceled
//     editions keep their page with a Canceled status; withdrawn ones come off the site.
//   - Past editions are never deleted, so their URLs keep working as recaps.
//   - data/events/*.json (the 510 team's files) are read for SweatPals links but never written.
import { readdir } from 'node:fs/promises';
import { writeFile } from 'node:fs/promises';
import { readJSON, writeJSON, exists } from './lib/util.mjs';
import { fetchHost, searchEvents, fetchEventPage, normalizeApiEvent, normalizeLdEvent, parseLink, EDGE, API } from './lib/sweatpals.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const STORE = ROOT + 'data/sweatpals.json';
const CONFIG = ROOT + 'data/config.json';
const TEAM_DIR = ROOT + 'data/events/';

export async function sync({ fetchImpl = fetch, now = new Date(), root = ROOT, log = console.log, downloadImages = true } = {}) {
  const store = await readJSON(root + 'data/sweatpals.json', { events: {} });
  const config = await readJSON(root + 'data/config.json', {});
  const host = config.sweatpalsHost || '510society_';
  const publicIds = new Set(config.publicPrivacyIds || []);
  const before = JSON.stringify(store);
  const events = { ...(store.events || {}) };

  // 1. Host listing (undocumented website endpoint).
  let listed = null, hostInfo = store.host || null;
  try {
    const user = await fetchHost(host, fetchImpl);
    hostInfo = { id: user.id, username: user.userName, name: user.fullName, members: user.followersCount ?? null, eventsCount: user.eventsCount ?? null, rsvps: user.attendeesCount ?? null };
    const upcoming = await searchEvents(user.id, { from: now.toISOString(), to: new Date(now.getTime() + 400 * 864e5).toISOString(), limit: 100 }, fetchImpl);
    const past = await searchEvents(user.id, { from: '2025-01-01T00:00:00.000Z', to: now.toISOString(), onePerEvent: true, byEnd: true, limit: 200 }, fetchImpl);
    listed = { upcoming, past };
  } catch (err) {
    log(`Host listing unavailable (${err.message}). Falling back to event links in data/events/.`);
  }

  const seen = new Set();
  const isPublic = (e) => (e.publishingState || 'published') === 'published' && (!publicIds.size || publicIds.has(e.privacyId));

  if (listed) {
    for (const [phase, list] of Object.entries(listed)) {
      for (const e of list) {
        if (String(e.eventType?.name || e.eventType || '').toUpperCase() === 'CLASS') continue; // recurring classes are not editions
        if (!isPublic(e)) { log(`Skipped non-public edition: ${e.name} (${e.publishingState}, privacy ${e.privacyId})`); continue; }
        let ld = null;
        if (phase === 'upcoming') {
          try { const page = await fetchEventPage(`https://sweatpals.com/${String(e.eventType?.name || e.eventType || 'event').toLowerCase()}/${e.alias}/${e.shortLocalInstance}`, fetchImpl); ld = page.ld || null; } catch (err) { log(`Could not read page for ${e.name}: ${err.message}`); }
        }
        const rec = normalizeApiEvent(e, ld);
        if (seen.has(rec.key)) continue;
        seen.add(rec.key);
        const prev = events[rec.key];
        events[rec.key] = { ...rec, firstSeen: prev?.firstSeen || now.toISOString(), state: 'listed' };
      }
    }
  }

  // 1b. Events the team pins by SweatPals id (data/events/*.json "sweatpalsId"). Featured even before
  //     the listing is switched to public; the page then shows "Tickets open soon" instead of a dead link.
  {
    const teamFilesPin = (await exists(root + 'data/events/')) ? (await readdir(root + 'data/events/')).filter((f) => f.endsWith('.json')) : [];
    for (const f of teamFilesPin) {
      const team = await readJSON(root + 'data/events/' + f, {});
      if (!team.sweatpalsId) continue;
      try {
        const res = await fetchImpl(`${API}/events/public/${team.sweatpalsId}`);
        if (!res.ok) { log(`Pinned event ${team.sweatpalsId} not found (${res.status}).`); continue; }
        const e = await res.json();
        if (e.deletedAt || e.publishingState !== 'published') { log(`Pinned event ${e.name} is not published.`); continue; }
        // a repeating SweatPals event: the team file names which date (instance) is ours
        if (team.instance) { const dur = new Date(e.endDate) - new Date(e.startDate); e.startDate = new Date(team.instance).toISOString(); e.endDate = new Date(new Date(team.instance).getTime() + dur).toISOString(); }
        const local = new Date(e.startDate).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
        const rec = normalizeApiEvent({ ...e, actualFrom: null, actualTo: null, instance: null, instanceEndDate: null, shortLocalInstance: local }, null);
        if (seen.has(rec.key)) continue;
        const pub = !publicIds.size || publicIds.has(e.privacyId);
        seen.add(rec.key);
        // the public event page carries the instance's real times, price and sale start
        try {
          const pg = await fetch(rec.url, { headers: { 'User-Agent': 'Mozilla/5.0 (510 Society site sync)' } });
          if (pg.ok) {
            const html = await pg.text();
            for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
              let j; try { j = JSON.parse(m[1]); } catch { continue; }
              if (j['@type'] !== 'Event') continue;
              if (j.name && String(j.name).trim()) rec.title = String(j.name).trim();
              if (j.startDate) rec.start = new Date(j.startDate).toISOString();
              if (j.endDate) rec.end = new Date(j.endDate).toISOString();
              const offers = [].concat(j.offers || []).filter((o) => o && o.price != null);
              if (offers.length) rec.tiers = offers.map((o) => ({ name: o.name || 'General Admission', description: '', price: Math.round(Number(o.price) * 100), currency: o.priceCurrency || 'USD', maxTickets: null, offers: [] }));
              break;
            }
            const ss = html.match(/"ticketSalesStartUtcTimeIso":"([^"]+)"/);
            if (ss) rec.salesStart = ss[1];
          }
        } catch (err) { log(`Event page for ${rec.title} unavailable (${err.message}).`); }
        const prev = events[rec.key];
        events[rec.key] = { ...rec, pinned: true, notPublic: false, privacyName: e.privacy?.name || null, firstSeen: prev?.firstSeen || now.toISOString(), state: 'listed' };
      } catch (err) { log(`Pinned event ${team.sweatpalsId} unavailable (${err.message}).`); }
    }
  }

  // 2. Single-entry links from the team's files (also the fallback when the listing is down).
  const teamFiles = (await exists(root + 'data/events/')) ? (await readdir(root + 'data/events/')).filter((f) => f.endsWith('.json')) : [];
  for (const f of teamFiles) {
    const team = await readJSON(root + 'data/events/' + f, {});
    const link = team.sweatpals; const p = link && parseLink(link);
    if (!p) continue;
    const match = Object.values(events).find((e) => e.alias === p.alias && (!p.date || e.date === p.date) && e.state === 'listed' && seen.has(e.key));
    if (match) continue;
    try {
      const page = await fetchEventPage(link.replace(/\/checkout$/, ''), fetchImpl);
      if (!page.ld) { log(`No event data on ${link} (${page.gone ? 'not found' : 'no structured data'}).`); continue; }
      const rec = normalizeLdEvent(link, page.ld);
      // Prefer an API record we already know about for the same alias/date (keeps one record per edition).
      const known = Object.values(events).find((e) => e.alias === rec.alias && e.date === rec.date && e.source === 'api');
      const k = known ? known.key : rec.key;
      events[k] = known ? { ...known, eventStatus: rec.eventStatus, availability: rec.availability, state: 'listed' } : { ...rec, firstSeen: events[k]?.firstSeen || now.toISOString(), state: 'listed' };
      seen.add(k);
    } catch (err) { log(`Could not read ${link}: ${err.message}`); }
  }

  // 3. Upcoming editions we listed before but SweatPals no longer lists: check their public page.
  if (listed) {
    for (const e of Object.values(events)) {
      if (seen.has(e.key) || e.state === 'withdrawn') continue;
      const ended = new Date(e.end || e.start) < now;
      if (ended) continue; // past editions stay as recaps
      try {
        const page = await fetchEventPage(e.url, fetchImpl);
        if (page.ld) {
          const ldDate = String(page.ld.startDate || '').slice(0, 10);
          Object.assign(e, { eventStatus: normalizeLdEvent(e.url, page.ld).eventStatus, availability: normalizeLdEvent(e.url, page.ld).availability });
          // Still public but not in the listing (e.g. made unlisted): unlisted editions come off the site.
          e.state = e.eventStatus === 'canceled' ? 'listed' : 'withdrawn';
          if (e.state === 'withdrawn') log(`No longer listed on SweatPals: ${e.title} (${ldDate}). Removed from the site.`);
        } else {
          e.state = 'withdrawn';
          log(`Withdrawn from SweatPals: ${e.title}. Removed from the site.`);
        }
      } catch (err) { log(`Could not re-check ${e.title}: ${err.message}. Keeping it as is.`); }
    }
  }

  // 4. Flyers (saved next to the other site images, never re-downloaded).
  if (downloadImages) {
    for (const e of Object.values(events)) {
      if (!e.imageId || e.state === 'withdrawn') continue;
      const path = `${root}${e.imageId}.webp`;
      if (await exists(path)) continue;
      try {
        const r = await fetchImpl(`${EDGE}/${e.imageId}?variant=l`);
        if (r.ok) await writeFile(path, Buffer.from(await r.arrayBuffer()));
      } catch { /* the build falls back to series photography */ }
    }
  }

  const sorted = Object.fromEntries(Object.entries(events).sort(([, a], [, b]) => new Date(a.start) - new Date(b.start)));
  const next = { _about: 'Written by scripts/sync-events.mjs from public SweatPals data. Do not edit by hand: put your changes in data/events/<slug>.json instead.', host: hostInfo, events: sorted };
  const changed = JSON.stringify({ ...next, updated: store.updated }) !== before;
  next.updated = changed ? now.toISOString() : store.updated || now.toISOString();
  if (changed) await writeJSON(root + 'data/sweatpals.json', next);
  const live = Object.values(sorted).filter((e) => e.state === 'listed' && new Date(e.end || e.start) >= now);
  log(`${changed ? 'Updated' : 'No changes'}: ${live.length} upcoming, ${Object.keys(sorted).length - live.length} past or withdrawn.`);
  return { changed, store: next };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  sync().catch((e) => { console.error('Sync failed, leaving existing data in place:', e.message); process.exit(0); });
}
