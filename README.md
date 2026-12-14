# The Pampered Paw Pet Resort & Spa 🐾

Booking site and staff dashboard for **The Pampered Paw**, 10797 State Highway 99N, Ada, OK 74820.
Branding (logo, blue `#066fc5` / `#0084ff` palette, photos), services, prices and policies come from
[thepamperedpawada.com](https://www.thepamperedpawada.com/).

## What it does

**For customers**
- Home page: services, founders' story, photo gallery, hours, first-visit checklist
- Services & rates: suite pricing (1–4 dogs sharing, high-volume season), cat condos, daycare and packages, spa price list, training, walking, pet shuttle
- FAQ: vaccinations, food, spay/neuter, heat, breeds, canine cough
- Booking requests for **dog boarding** (choose 4x6, 4x4 or 2x3 suite, sharing or separate), **cat boarding** and **doggie daycare** (full/half day, weekdays only), with per-dog spa add-ons, pet shuttle, in-house food and a live price estimate
- Drop-off/pick-up window reminders, capacity check, and warnings (daycare needs spayed/neutered dogs, shuttle is weekdays only, etc.)
- Links to the existing Gingr **Customer Portal** for profiles, waivers and shot records
- "Check my booking" lookup by reference number

**For staff** (click **Staff**, default PIN `1234`)
- **Today**: pets in house, suites and daycare counts, arrivals/departures with check-in/out, shuttle runs, printable care sheet (meds, in-heat, spa due, house food)
- **Bookings**: search, approve/decline, mark paid, text/email the owner a ready-made confirmation, staff notes, CSV export
- **Calendar**: suites and daycare booked each day, with high season highlighted
- **Settings**: suite counts and rates, high-season dates, daycare/spa/shuttle prices, PIN, backup/restore, demo data

## Things to check

- **Suite counts** (how many 4x6, 4x4, 2x3 and cat condos) and **daycare capacity** are placeholders. Set them in Settings.
- **High-season dates** aren't on the website. Placeholder holiday dates are in Settings.
- **High-season price for 4 dogs sharing** isn't listed on the website. It's set to the regular price + $3, matching every other high-season price.
- The website lists different prices in two places. The app uses the dedicated service pages:
  - Pet shuttle: the homepage says "$20 one way / $40 round trip", but the Pet Shuttle page says $15–20 / $25–30.
  - Dog walking: the homepage says "$30 per walk", but the Dog Walking page says $15–45.
- Headings use Fraunces as a free stand-in for the site's Recoleta font (Recoleta is a paid font). Body text is Work Sans, as on the site.

## Running it

No install or build step. Open `index.html` in a browser, or host the folder on any static host (GitHub Pages, Netlify, etc.).

## Limitation (prototype)

Data is stored in the browser's `localStorage`, so bookings made on a customer's phone **are not visible** on the staff computer, and the PIN is not real security. Taking real online requests needs a shared backend (e.g. Supabase or Firebase) with staff logins and text/email alerts, or an integration with the Gingr portal the business already uses.

## Files

- `index.html`: page shell
- `styles.css`: styling (brand colors and fonts)
- `app.js`: all app logic (routing, pricing, booking, staff dashboard)
- `assets/`: logo, favicon and photos from the business website
