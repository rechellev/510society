# 510 Society

The 510 Society website: Home, Events, one page per event edition, About, Partner with 510, and the partner one-pager. Hosted on GitHub Pages from `main`.

## How events get on the site
Publish a public event on SweatPals. Within the hour, `.github/workflows/sync-events.yml` picks it up and builds its page at `/events/<name-month-year>/`. It also shows on Home (the next one is featured below the hero) and on Events. When an event ends, it moves to the archive and its URL becomes the recap. Details: `docs/sweatpals-integration.md`.

- Add photos, schedule, lineup, FAQs, access details or a recap to an event: `docs/editing-events.md`
- 2027 roadmap (copied from the Studio board): `data/roadmap-2027.json`
- Photo alt text: `data/photo-alt.json`
- Hand-written partner details for past events: `data/partner-notes.json`

## Commands
```
node scripts/sync-events.mjs   # read SweatPals (public pages only, no key)
node scripts/build.mjs         # rebuild pages and the marked sections of the hand-written pages
node --test tests/lifecycle.test.mjs
node tests/a11y/run.mjs        # accessibility suite (serve the folder on :8510 first)
```
Hand-written pages (index, events, about, partners, one-pager) only change between `<!-- build:name -->` markers when the build runs. Everything else in them is yours to edit.

## Forms and email
The mailing list and partner inquiry forms both send to 510societyy@gmail.com through FormSubmit. The first submission sends an activation email to that inbox; click Activate once.

## Accessibility
WCAG 2.2 AA is a release requirement. Report: `docs/accessibility-report.md`. VoiceOver script: `docs/voiceover-script.md`.

Analytics: GoatCounter at https://510society.goatcounter.com (cookie-free).
