# How SweatPals feeds the site

## What SweatPals offers (checked December 11, 2026)

| Option | Can it read 510's published events? | Notes |
|---|---|---|
| Public REST API | No public, documented API exists | SweatPals' Help Center lists no API for event listings. |
| Webhooks | None offered | Nothing fires when an event is published or edited. |
| Zapier (the "API key" in Settings > Integrations) | No | Its triggers cover tickets, members, orders, check-ins and the waitlist only. There is no "event published" or "event updated" trigger. The key belongs to Zapier and is not used by this site. |
| Embeds (Schedule / Experience widget) | Displays them, but in an iframe | Content isn't on the 510 domain, can't be indexed, and has accessibility gaps (see below). |
| Public event pages | Yes | Every public event page includes schema.org `Event` data: name, dates, place, status (scheduled, canceled, postponed) and availability (in stock, sold out). |
| SweatPals website's own listing endpoint | Yes, but undocumented | This is what sweatpals.com uses to list a host's events. It can change without notice. |

**Blocker:** this account has no supported, documented way to read event listings or to get a publish/update trigger. A true "publish on SweatPals, the site updates instantly" trigger isn't possible today.

## What the site does instead

1. **Hourly sync** (`.github/workflows/sync-events.yml`, runs at 7 minutes past each hour on GitHub). It reads 510's public listing and each upcoming event's public page, then rebuilds the site. A newly published SweatPals event shows up on the site within about an hour, with no site edit. To publish right away, open **Actions > Sync events from SweatPals > Run workflow**.
2. **No keys anywhere.** Only public pages are read, so no API key is stored in the repo or in the browser.
3. **Single-entry fallback.** If the listing endpoint ever stops working, create `data/events/<any-name>.json` containing just the SweatPals link:
   ```json
   { "sweatpals": "https://sweatpals.com/event/pilates-prosecco-1e/2027-01-09" }
   ```
   The next sync reads that public page, and Home, Events and the event page all update together.
4. **Ask SweatPals.** It's worth emailing support@sweatpals.com to request a read API or an "event published" Zapier trigger. If either ships, the sync can switch to it without changing the pages.

## Rules the sync follows

- One record per edition, keyed by its SweatPals id. Repeated syncs never create duplicates, and a run with no changes leaves the files untouched, so there's no hourly commit noise.
- Only `published` events with the public privacy setting (`data/config.json`) are kept. Drafts, private events and unlisted events never reach the site.
- If an upcoming edition disappears from SweatPals, the sync checks its public page. A canceled event keeps its page with a Canceled notice. An unlisted or removed event comes off every listing, and its URL shows a "no longer listed" page.
- Sold out and canceled statuses come from SweatPals' own structured data.
- After an event ends it moves from Upcoming to the archive, and its URL stays the same as the recap page.
- URLs are assigned once (`data/slugs.json`) and never change, even if the date moves.
- `data/events/*.json` belongs to the 510 team. The sync reads it but never writes to it.

## Ticket buttons

- **On sale:** the button goes straight to that edition's SweatPals checkout (`…/<date>/checkout`). A "Continue on SweatPals" link to the listing sits next to it.
- **Before sales open:** the button goes to the listing, where guests can join the presale list. The checkout page shows nothing to buy before then.
- **Sold out:** the waitlist on the listing, if the waitlist is on.

## Checkout embed

The template can show SweatPals' official checkout embed per event (`"checkout": { "embed": true, "embedSrc": "<script URL from the SweatPals Embeds tab>" }`). It's **off by default**. In SweatPals' embed code, the dialog has no accessible name, the close button is a bare "✖" with no label, and the checkout iframe has no title. The site patches those three on the fly when the embed is on, and always keeps the "Continue on SweatPals" link visible. Turn it on for an event only after the VoiceOver and keyboard checks in `docs/accessibility-report.md` pass on that event.
