# Accessibility test report: 510 Society site rebuild

- **Target:** WCAG 2.2 Level AA, treated as a release requirement.
- **Branch:** `site-rebuild-a11y`
- **Tested:** December 11, 2026, in Chrome (Playwright) with axe-core 4.14 tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa and best-practice.
- **Raw results:** `tests/a11y/results.json` and `tests/a11y/sweatpals-results.json`
- **To re-run:** serve the repo (`python3 -m http.server 8510`), then run `node tests/a11y/run.mjs` and `node tests/a11y/sweatpals-handoff.mjs`.

**Status: automated and scripted checks pass. Not release-ready until the open items in section 6 are closed by a person.**

## 1. Routes tested

Every route was tested at 1280 px and at 390 px.

| Template | Route |
|---|---|
| Home | `/index.html` |
| Events (upcoming + archive + albums) | `/events.html` |
| About | `/about.html` |
| Partner with 510 | `/partners.html` |
| Partner one-pager, HTML version of the PDF | `/one-pager.html` |
| Event page, upcoming, presale | `/events/pilates-and-prosecco-january-2027/` |
| Event page, upcoming, multi-day | `/events/wellness-weekend-w-san-francisco-january-2027/` |
| Event page, past recap | `/events/pilates-and-prosecco-breast-cancer-celebration-october-2026/` |
| Withdrawn and canceled states | Generated in `tests/lifecycle.test.mjs` |

## 2. Results

| Check | Scope | Result |
|---|---|---|
| axe | 8 templates × 2 widths, plus 6 interactive states: mobile menu open, Events album open, recap album open, partner form after an invalid submit, list form with an invalid email, and event page with the ticket bar showing | **0 violations in 22 runs.** axe also marked some items "needs review": text over photos (color contrast) and label/name matches. Those are covered by the manual pixel test below and by item 6.4. |
| Keyboard only | Tab through every page at both widths (16 runs, 20 to 72 stops each). Each stop is checked for being visible, having a focus indicator (3 px outline plus a 7 px contrasting ring), and not being covered by the sticky header or ticket bar. | **0 problems** |
| Mobile menu | Open with Enter, `aria-expanded` updates, Escape closes and puts focus back on the menu button | Pass |
| Photo albums | Open with Enter. Focus moves into the dialog and stays in the dialog, never on the page behind. Arrow keys change photos, the caption gives "Photo n of N" plus alt text, Escape closes, and focus returns to the album you opened. | Pass on Events and on the recap page |
| Accordions | Event FAQs open with Enter and close with Space (native `details`/`summary`) | Pass |
| Partner inquiry form | An empty submit focuses an error summary. Each of the 4 required fields gets `aria-invalid` plus a tied message, and the summary links move focus to the field. A successful send (network stubbed) announces through `role="status"`. | Pass |
| Mailing list form | An invalid email shows a field error and the summary takes focus. A failed send announces an email fallback link. | Pass |
| Events filter | Toggle buttons use `aria-pressed`, and the result count is announced ("2 events shown") | Pass |
| Reflow at 320 CSS px | All 8 templates: no text cut off or needing sideways scrolling. Wide tables and decorative rails scroll inside their own focusable regions. | Pass |
| 200% zoom (1280 px window = 640 CSS px) | All 8 templates | Pass |
| Reduced motion | Home, Events, About and Partner with `prefers-reduced-motion: reduce`: the slideshow doesn't advance, 0 running animations, no hidden "reveal" content, and the flyer rail doesn't move | Pass |
| "Pause animations" button | Same 4 pages with normal settings: stops every looping animation and the slideshow, sets `aria-pressed="true"`, and is remembered per browser | Pass |
| Text on hero photos | Every hero slide on 7 templates at both widths. Text is hidden, then each line of text is measured against the 95th-percentile background pixel under it: 4.5:1 for normal text, 3:1 for large text. | **493 checks, 0 below threshold** |
| Button states | Primary on dark, primary on blue, green on blue, form button, section links and FAQ rows, in default, hover and focus states. Text needs 4.5:1, and the focus indicator needs 3:1 against its surroundings. | Pass. Lowest text ratio 7.96:1, lowest focus indicator 7.96:1. |
| Publishing lifecycle | `node --test tests/lifecycle.test.mjs` | **8 of 8 pass**, see section 5 |

## 3. What was fixed

- **Structure:** every page now has a skip link, `header`, `nav` with a name, `main`, and `footer` landmarks. The hero was moved out of `<header>`, which had made it a second banner. Heading levels no longer skip (h4 became h3 under h2). Current page is marked with `aria-current`. Breadcrumbs added on event pages.
- **Focus:** before this, the site had no focus styles at all. Now there's a two-tone focus ring that works on dark, light and blue sections. The mobile menu became a real disclosure button. Focus can no longer hide under the sticky header or ticket bar, because `scroll-padding` plus a focus listener keeps the focused control in view. Anything inside an animated "reveal" block shows the moment it receives focus.
- **Content visible without animation:** "reveal" blocks were invisible until JavaScript ran. They're now visible by default, and if the animation never runs they show after 2.5 seconds anyway.
- **Motion:** the hero slideshow has Previous, Pause and Next buttons, and the flyer rail has its own pause button. Every page has a "Pause animations" control. Marquees and galleries pause on hover and on focus. Reduced-motion settings are respected everywhere. The custom cursor, the word-by-word heading animation and the gradient-painted headlines were removed.
- **Contrast:** a stronger photo scrim on all heroes. Blue headline words on ivory sections were about 1.8:1 and are now dark green on a blue highlight. Footer and partner-page labels were darkened. Buttons are now solid instead of gradient.
- **Images:** 83 photos have specific alt text in `data/photo-alt.json`, used in galleries and albums. Duplicated marquee and gallery copies are hidden from assistive tech with `alt=""`. Decorative backgrounds are CSS. Flyers have alt text describing their text.
- **Live text:** dates, times, venues, prices, timed price windows (in a real table) and ticket status are built into the HTML at build time, not filled in by script.
- **Forms:** visible labels, required and optional marked in text, `autocomplete`, an error summary with links, per-field messages tied with `aria-describedby`, and success or failure in a status region. Fixed a bug where clearing an error on blur shifted the Submit button out from under the pointer. Each input is at least 44 px tall.
- **Roadmap:** the grid was meaningless to screen readers (colored dots in divs). It's now a real table with a caption, column and row headers, and a text label for each dot (confirmed, planned, partner slot open), plus a month-by-month list under 1000 px.
- **Partner PDF:** `one-pager.html` holds the same information as text, with a table for the case studies.
- **Venue access:** every event page has a "Venue and access" section with an accommodations email. It's prefilled with the event name, and verified details show only once the team adds them with a date.
- **Links that open SweatPals in a new tab** say so to screen readers.

## 4. SweatPals handoff (third party, flagged separately)

`tests/a11y/sweatpals-handoff.mjs` checked `sweatpals.com/event/pilates-prosecco-1e/2027-01-09` and `…/checkout`.

| Issue | Where | Impact | Status |
|---|---|---|---|
| Button with no accessible name (axe `button-name`, critical) | Event page on mobile, the first control in the header | Screen reader users hear "button" with no purpose | **Open with SweatPals** |
| Many tab stops with no visible focus style: 12 of the first 40 on mobile, 18 of 40 on the checkout page | Event and checkout pages | Keyboard users lose their place (WCAG 2.4.7) | **Open with SweatPals** |
| Checkout page title is "Sweatpals - Find What Moves You" and doesn't name the event | Checkout | WCAG 2.4.2 | **Open with SweatPals** |
| Before sales open, checkout shows only "Login" | Checkout | Not a defect. The site sends presale traffic to the listing instead. | Handled on our side |
| Embed dialog has no name, its close button is an unlabeled "✖", and its iframe has no title (from reading SweatPals' embed script) | Checkout embed | WCAG 4.1.2 | Embed is **off by default**. When turned on, the site adds the missing name, label and title. The SweatPals fix is still needed. |
| Purchase steps (ticket selection, payment, confirmation) | Checkout | Not testable until sales open December 18, and not without making a purchase | **Untested: needs a person** |

**Equivalent accessible booking path:** every ticket button is a plain link to the SweatPals listing or checkout, with a separate "Continue on SweatPals" link. The page also offers the accommodations email (`510societyy@gmail.com`) for anyone who can't complete checkout. **Recommendation:** send SweatPals the three open issues above. Until checkout is verified with VoiceOver, put a line in the presale text and email saying guests can email 510 to book if checkout doesn't work for them.

## 5. Publishing lifecycle (`tests/lifecycle.test.mjs`, 8 of 8 pass)

These run the real sync and build code against a stand-in for SweatPals:

1. One public SweatPals event creates one branded page and appears on Home (featured below the hero) and on Events, with no site edit. The ticket button goes to that edition's checkout.
2. Changing the date or venue on SweatPals updates the page, Home and Events. The URL stays the same.
3. Running the sync four times creates no duplicates and doesn't rewrite the data file.
4. Sold out shows "Sold out" and removes the checkout button. Canceled shows a canceled notice, even after SweatPals drops it from the listing.
5. Draft and private events never appear. An event made unlisted later comes off all listings.
6. After the event: it leaves Upcoming, joins the archive, and the same URL becomes the recap with the team's photos.
7. The team's own file (`data/events/*.json`) is never overwritten, and its schedule, FAQ and tagline stay on the page after SweatPals edits.
8. If SweatPals' listing is down, a SweatPals link in `data/events/` alone still publishes the event everywhere.

**Live check on real data:** the current SweatPals account produced 14 pages: 2 upcoming (Pilates & Prosecco, January 9; Wellness Weekend, January 22 to 24) and 12 past editions, with no duplicates. The fully live test still needs a person; see 6.6.

## 6. Still open: needs human verification

1. **VoiceOver with Safari, event journey** (macOS and iOS): Home → "Get tickets" → Pilates & Prosecco page → hear the date, time, venue, price and status in the "facts" list → open "See ticket options" → read the pricing table → activate the ticket button and confirm VoiceOver announces that it opens SweatPals in a new tab. Script: `docs/voiceover-script.md`.
2. **VoiceOver with Safari, sponsor journey:** Partner page → roadmap table on Mac and month list on iPhone → "Read the one-pager" → inquiry form: submit it empty, hear the error summary, fix the errors, send, hear the thank-you message.
3. **VoiceOver, the SweatPals handoff:** listing → presale signup now, and checkout after December 18. Record anything that blocks purchase under section 4.
4. **Label review:** axe flagged 26 "label and visible text" items for review (mostly links whose visible text continues with "(opens SweatPals in a new tab)" for screen readers). Confirm Voice Control users can say the visible text.
5. **Text over photos outside heroes:** event cards and teaser tiles sit on gradients over photos. axe can't measure these, and the pixel test above covered heroes only. Spot-check on a phone in bright light.
6. **Live publish test:** publish a throwaway public event on SweatPals, run the workflow (Actions > Run workflow), and confirm it appears on Home and Events. Change its date, re-run, and confirm. Then unlist it.
7. **Venue access for January 9:** SweatPals lists only "Oakland, CA". Step-free access, restrooms and parking need to be confirmed with the venue and added to `data/events/pilates-and-prosecco-january-2027.json`.
8. **Real email delivery:** form sends were stubbed in tests. Submit each form once for real, and click FormSubmit's one-time activation email in the 510 inbox if it asks.
9. **Windows high-contrast mode and Firefox:** not tested.
