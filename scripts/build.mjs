// Build the 510 Society site from data/.
//
//   node scripts/build.mjs
//
// Reads:  data/sweatpals.json (sync output), data/events/<slug>.json (510 team), data/slugs.json,
//         data/partner-notes.json, data/photo-alt.json, data/roadmap-2027.json, data/config.json
// Writes: events/<slug>/index.html + event.ics for every edition, events.json (for page scripts),
//         data/slugs.json (stable URLs, never shrinks), and the marked regions in
//         index.html, events.html, about.html, partners.html (<!-- build:name --> ... <!-- /build:name -->).
// Everything outside the marked regions of the hand-written pages is left alone.
import { readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { readJSON, writeJSON, writeText, exists, esc } from './lib/util.mjs';
import { buildModel } from './lib/model.mjs';
import { eventPage, withdrawnPage, icsFile, homeUpcoming, homePast, homeNext, eventsUpcoming, archive, roadmapHtml, formatsSection, navHtml, setNavEvents, footerHtml, listSignup } from './lib/render.mjs';

export async function build({ root = new URL('..', import.meta.url).pathname, now = new Date(process.env.BUILD_NOW || Date.now()), log = console.log } = {}) {
  const config = await readJSON(root + 'data/config.json', {});
  const store = await readJSON(root + 'data/sweatpals.json', { events: {} });
  const slugs = await readJSON(root + 'data/slugs.json', {});
  const notes = await readJSON(root + 'data/partner-notes.json', {});
  const alts = await readJSON(root + 'data/photo-alt.json', {});
  const flyerColors = await readJSON(root + 'data/flyer-colors.json', {});
  const roadmap = await readJSON(root + 'data/roadmap-2027.json', { properties: [], items: [] });
  const team = {};
  if (await exists(root + 'data/events/')) for (const f of (await readdir(root + 'data/events/')).filter((f) => f.endsWith('.json'))) team[f.replace(/\.json$/, '')] = await readJSON(root + 'data/events/' + f, {});
  delete notes._about;

  const model = buildModel({ store, team, slugs, notes, alts, config, now, flyerColors });
  // keep the roadmap in step with SweatPals: listed 2027 events confirm (or join) the board
  for (const ev of model.upcoming || []) {
    if (!String(ev.start).startsWith(String(roadmap.year || 2027))) continue;
    const d = new Date(ev.start), prop = ev.series?.name || '';
    const near = roadmap.items.find((it) => it.date && Math.abs(new Date(it.date) - d) <= 3 * 864e5 && (it.property === prop || it.title === prop));
    const local = d.toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
    if (near) { near.date = local; near.month = d.getMonth() + 1; near.status = 'confirmed'; }
    else roadmap.items.push({ title: prop || ev.title, edition: ev.title.replace(/^.*?:\s*/, ''), property: prop || '510 Originals', month: Number(local.slice(5, 7)), date: local, end: null, when: '', status: 'confirmed', partnerSlot: false, market: '', kind: '' });
  }
  roadmap.items.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const planCount = roadmap.items.length;
  setNavEvents(model.upcoming.map((e) => ({ label: e.navLabel, title: e.title, when: e.when.card || e.when.short, path: e.path })));

  // 1. One page per edition. URLs never change once assigned (data/slugs.json).
  for (const ev of model.events) {
    const dir = `${root}events/${ev.slug}/`;
    if (!ev.public) { await writeText(dir + 'index.html', withdrawnPage(ev.slug, { config })); await rm(dir + 'event.ics', { force: true }); continue; }
    await writeText(dir + 'index.html', eventPage(ev, { config, now, alts, model }));
    await writeText(dir + 'event.ics', icsFile(ev, config));
  }
  await writeText(root + 'events/index.html', `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Events · 510 Society</title><meta http-equiv="refresh" content="0; url=../events.html"><link rel="canonical" href="${config.siteUrl}events.html"></head><body><main><p><a href="../events.html">See all 510 Society events</a></p></main></body></html>\n`);
  await writeJSON(root + 'data/slugs.json', Object.fromEntries(Object.entries(model.registry).sort()));

  // 2. events.json for the page scripts (Partner page live data, client-side expiry).
  const pub = (e) => ({ slug: e.slug, page: e.path, title: e.title, series: e.series.name, start: e.start, end: e.end, date: e.date, venue: e.whereShort, city: e.venue.city, url: e.url, ticket: e.ticket?.href || null, status: e.status.code, statusLabel: e.status.label, price: e.price.short, image: e.artwork.src, going: e.going, summary: e.summary, sponsors: e.sponsors });
  const h = store.host || {};
  await writeJSON(root + 'events.json', {
    source: 'sweatpals', updated: store.updated,
    stats: { events: h.eventsCount ?? model.past.length, rsvps: h.rsvps ?? model.past.reduce((n, e) => n + e.going, 0), members: h.members ?? null, activations: model.past.reduce((n, e) => n + e.sponsors.length, 0) },
    events: model.upcoming.map(pub), past: model.past.map(pub),
  });

  // 3. Generated regions inside the hand-written pages.
  const regions = {
    'index.html': { nav: navHtml('', 'home'), footer: footerHtml('', config), 'home-upcoming': homeUpcoming(model, '', config), 'home-past': homePast(model, ''), 'home-next': homeNext(model, ''), 'list-signup': listSignup({ config, source: 'Home', id: 'list' }) },
    'events.html': { nav: navHtml('', 'events'), footer: footerHtml('', config), 'events-upcoming': eventsUpcoming(model, '', config), 'photo-alt': `<script type="application/json" id="photo-alt">${JSON.stringify(alts)}</script>`, 'list-signup': listSignup({ config, source: 'Events', id: 'list' }) },
    'about.html': { nav: navHtml('', 'about'), footer: footerHtml('', config), 'list-signup': listSignup({ config, source: 'About', id: 'list' }) },
    'partners.html': { nav: navHtml('', 'partners'), footer: footerHtml('', config), 'list-signup': listSignup({ config, source: 'Partners', id: 'list', heading: 'Not a brand? Join the guest list', lede: 'Come see it for yourself. Presales and new dates go to the list first.' }) },
    'one-pager.html': { nav: navHtml('', 'partners'), footer: footerHtml('', config) },
  };
  for (const [file, parts] of Object.entries(regions)) {
    if (!(await exists(root + file))) continue;
    let html = await readFile(root + file, 'utf8');
    for (const [name, content] of Object.entries(parts)) {
      const re = new RegExp(`(<!-- build:${name} -->)[\\s\\S]*?(<!-- /build:${name} -->)`);
      if (re.test(html)) html = html.replace(re, (_, a, b) => `${a}\n${content}\n${b}`);
    }
    // partner form: "Event or moment" lists what's actually on the 2027 board, soonest first
    if (file === 'partners.html') {
      const today = now.toISOString().slice(0, 10);
      const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const opts = roadmap.items.filter((it) => !it.date || it.date >= today).slice().sort((a, b) => (a.month || 13) - (b.month || 13) || String(a.date).localeCompare(String(b.date))).map((it) => {
        const name = it.edition && it.edition !== it.title ? `${it.title}: ${it.edition}` : it.title;
        const m = it.month ? MON[it.month - 1] : '';
        return `<option>${esc(name)}${m ? ` (${m})` : ''}</option>`;
      }).join('');
      html = html.replace(/(<select id="pf-moment"[^>]*>)[\s\S]*?(<\/select>)/, `$1<option>Open to ideas</option>${opts}<option>A full season or property</option>$2`);
    }
    // Events page: the photo strip is the one list of past events. Every past edition gets a card,
    // hand-made albums for dates without a page are kept, newest first.
    if (file === 'events.html') {
      html = html.replace(/(<div class="album-rail"[^>]*>)([\s\S]*?)(<\/div>\s*<\/div>\s*<\/section>)/, (all, open, inner, close) => {
        const items = inner.match(/<(a|button) class="alb[\s\S]*?<\/\1>/g) || [];
        const have = new Set(items.map((it) => (it.match(/href="(events\/[^"]*)"/) || [])[1]).filter(Boolean));
        const dated = items.map((it) => ({ t: Date.parse((it.match(/data-when="([^"]*)"/) || [])[1] || '') || 0, h: it }));
        for (const e of model.past) {
          if (have.has(e.path)) continue;
          const ph = [...(e.recap?.photos || []).map((x) => x.src)];
          if (e.heroPhoto && !ph.includes(e.heroPhoto)) ph.push(e.heroPhoto);
          if (!ph.length && e.artwork?.src) ph.push(e.artwork.src);
          if (!ph.length) continue;
          const when = new Date(e.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles' });
          const n = (e.recap?.photos || []).length;
          const imgs = ph.slice(0, 3).map((src, i) => `<img${i ? ` class="alb-b${i - 1}"` : ''} src="${esc(src)}" alt="" loading="lazy">`).join('');
          dated.push({ t: Date.parse(e.start), h: `<a class="alb reveal" href="${e.path}" data-photos="${esc(ph.join('|'))}" data-title="${esc(e.title)}" data-when="${when}" data-page="${e.path}"><span class="alb-stack">${imgs}</span><span class="alb-cap"><span class="when">${when}</span><b>${esc(e.title)}</b><span class="alb-n">${n ? `${n} photo${n > 1 ? 's' : ''} · ` : ''}See the event</span></span></a>` });
        }
        dated.sort((a, b) => b.t - a.t);
        return open + dated.map((d) => d.h).join('') + close;
      });
    }
    // 2027 counts always follow the roadmap file
    html = html.replace(/<b>\d+<\/b><span>Events planned for 2027/g, `<b>${planCount}</b><span>Events planned for 2027`).replace(/<b>\d+<\/b><span>moments on the 2027 board/g, `<b>${planCount}</b><span>moments on the 2027 board`).replace(/\d+ moments across (\d+) properties/g, `${planCount} moments across $1 properties`);
    await writeFile(root + file, html);
  }
  log(`Built ${model.events.filter((e) => e.public).length} event pages (${model.upcoming.length} upcoming, ${model.past.length} past, ${model.withdrawn.length} withdrawn).`);
  return model;
}

if (import.meta.url === `file://${process.argv[1]}`) build().catch((e) => { console.error(e); process.exit(1); });
