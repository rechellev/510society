// Third-party check: the SweatPals pages our ticket buttons hand off to. Report only; we can't fix these.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const URLS = process.argv.slice(2).length ? process.argv.slice(2) : ['https://sweatpals.com/event/pilates-prosecco-1e/2027-01-09', 'https://sweatpals.com/event/pilates-prosecco-1e/2027-01-09/checkout'];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
const out = [];
for (const url of URLS) for (const w of [1280, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 860 } });
  await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(2500);
  await p.addScriptTag({ content: AXE });
  const v = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => ({ id: x.id, impact: x.impact, help: x.help, count: x.nodes.length, sample: x.nodes.slice(0, 2).map((n) => n.target.join(' ')) })));
  const stops = []; for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); stops.push(await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { t: e.tagName, n: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40), ring: cs.outlineStyle !== 'none' || cs.boxShadow !== 'none' }; })); }
  const title = await p.title(); const lang = await p.getAttribute('html', 'lang');
  out.push({ url, width: w, title, lang, violations: v, firstTabStops: stops.slice(0, 12), noVisibleFocus: stops.filter((s) => !s.ring).length });
  console.log(url, w, v.map((x) => `${x.id}×${x.count}`).join(', ') || 'no axe violations', `| ${stops.filter((s) => !s.ring).length}/40 tab stops without a visible focus style`);
  await p.close();
}
await b.close();
writeFileSync(new URL('./sweatpals-results.json', import.meta.url), JSON.stringify(out, null, 1));
