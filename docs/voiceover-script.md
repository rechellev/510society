# VoiceOver + Safari test script

Turn on VoiceOver (Mac: Cmd+F5 · iPhone: Settings > Accessibility > VoiceOver). Use Safari. For each step write down Pass, or what you heard instead, in `docs/accessibility-report.md` section 6.

## Event journey (Mac, then iPhone)
1. Open the Home page. Press Tab once: you should hear "Skip to main content". Press Return: focus jumps to the page content.
2. Open the rotor (Mac: VO+U, Headings). Headings read in order: "Where Wellness meets Libations", "Your next Saturday", "Pilates & Prosecco"...
3. Go to the "Get presale access" or "Get tickets" button. You should hear the label plus "opens SweatPals in a new tab".
4. Open the Pilates & Prosecco page. The facts list reads Date, Time, Venue, Tickets as label and value pairs.
5. Activate "See ticket options". Read the pricing table with VO+arrow keys: the column headers (Price window, Dates, Price) are announced.
6. Open an FAQ question: you hear "collapsed" then "expanded".
7. On a past event (Breast Cancer Celebration), open a photo: the dialog name is announced, arrows move between photos, Escape returns you to the photo you opened.
8. iPhone: open the menu button and hear "Menu, collapsed button". Double tap: "expanded". Swipe through the links.

## Sponsor journey
1. Partner page: on the Mac, navigate the roadmap table (VO+Cmd+arrows). Each dot says the event name, date and status. On iPhone, the month list reads the same items.
2. "Read the one-pager": every number from the PDF is there as text.
3. Inquiry form: press Send with every field empty. You hear the error summary ("There are 4 problems..."). Each field announces "invalid data" and its message. Fix the fields, then send: you hear the thank-you message.

## SweatPals handoff
1. From the event page, activate the ticket button. In SweatPals, confirm you can reach the presale signup (before Dec 18) or tickets and checkout (after) using only VoiceOver.
2. Note anything unnamed or unreachable. Those go to SweatPals support.
