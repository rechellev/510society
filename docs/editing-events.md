# Editing an event page

Every event page builds itself from SweatPals: the flyer, title, date, time, venue, ticket tiers, timed prices, sponsors and status. A new event looks complete from the SweatPals cover and description alone.

To add more, create or edit `data/events/<page-name>.json`. The page name is the end of the event's URL, for example `pilates-and-prosecco-january-2027`. Anything in this file survives every sync. Leave out any field you don't need.

```json
{
  "sweatpals": "https://sweatpals.com/event/pilates-prosecco-1e/2027-01-09",
  "tagline": "Bay Area Tour: Oakland",
  "artwork": { "src": "my-campaign-art.jpg", "alt": "Describe what the artwork shows and any text on it" },
  "about": "Replaces the SweatPals description on this page.",
  "tiers": {
    "General Admission": { "includes": ["45-minute mat Pilates", "A glass of Prosecco"] },
    "VIP": { "includes": ["Everything in GA", "Swag bag"], "note": "Limited to 40" }
  },
  "schedule": [{ "time": "11:00 AM", "item": "Check-in", "detail": "Grab your mat and a pour" }],
  "lineup": [{ "role": "Instructor", "name": "Name", "photo": "photo.jpg" }, { "role": "DJ", "name": "Name" }],
  "sponsors": [{ "name": "Brand", "what": "Prosecco pours", "url": "https://brand.example" }],
  "faq": [{ "q": "Is there parking?", "a": "Yes, free street parking on Valdez." }],
  "access": {
    "verified": "January 2, 2027, by phone with the venue",
    "items": [
      { "label": "Entrance", "value": "Step-free entrance on Valdez St" },
      { "label": "Restrooms", "value": "Accessible restroom on the main floor" },
      { "label": "Parking", "value": "Street parking; accessible spaces at the front" }
    ]
  },
  "recap": { "summary": "How it went, in two sentences.", "photos": ["pk-crowd.jpg", "pk-stage.jpg"], "stats": [{ "value": "8", "label": "vendors" }] },
  "checkout": { "embed": false }
}
```

- **Photos:** put the file in the repo root, then add its alt text to `data/photo-alt.json`. Alt text describes what's in the photo, like "Guests in pink stretching on pink mats". Don't write "photo of".
- **Access details:** fill in `access` only with details you've confirmed with the venue, and set `verified` to when and how you confirmed them. Until then, the page says the details are being confirmed and shows the accommodations email.
- **Roadmap:** edit `data/roadmap-2027.json`. It's copied from the 2027 board in the Studio.
- After saving, the site rebuilds on its own when the change is pushed to `main`.
