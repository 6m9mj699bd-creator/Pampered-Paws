# The Pampered Paw Pet Resort & Spa 🐾

Website and price estimator for **The Pampered Paw**, 10797 State Highway 99N, Ada, OK 74820.
Branding (logo, blue `#066fc5` / `#0084ff` palette, photos), services, prices and policies come from
[thepamperedpawada.com](https://www.thepamperedpawada.com/).

## What it does

A public website for the business. It keeps their current workflow: **all booking happens in their existing Gingr Customer Portal** (`thepamperedpawada.gingrapp.com`), exactly like their current site's "Book Now!" button.

- **Home**: services, founders' story, photo gallery, hours, first-visit checklist
- **Services & rates**: suite pricing (1–4 dogs sharing, high-volume season), cat condos, daycare and packages, spa price list, training, walking, pet shuttle
- **Price estimator**: pick dog boarding (4x6, 4x4 or 2x3 suite, sharing or separate), cat boarding or daycare (full/half day, weekdays only), dates, per-dog spa add-ons, shuttle and in-house food to see an itemized estimate, plus reminders of drop-off/pick-up windows and policies. It then links to the Customer Portal or the phone number. Nothing is saved or sent.
- **FAQ**: vaccinations, food, spay/neuter, heat, breeds, canine cough
- "Book Now!" buttons open the Customer Portal

Prices and business details live in the `BUSINESS` object at the top of `app.js`.

## Things to check

- **High-season dates** aren't on the website. Placeholder holiday dates are in `BUSINESS.highSeason` in `app.js`.
- **High-season price for 4 dogs sharing** isn't listed on the website. It's set to the regular price + $3, matching every other high-season price.
- The website lists different prices in two places. The app uses the dedicated service pages:
  - Pet shuttle: the homepage says "$20 one way / $40 round trip", but the Pet Shuttle page says $15–20 / $25–30.
  - Dog walking: the homepage says "$30 per walk", but the Dog Walking page says $15–45.
- Headings use Fraunces as a free stand-in for the site's Recoleta font (Recoleta is a paid font). Body text is Work Sans, as on the site.

## Running it

No install or build step. Open `index.html` in a browser, or host the folder on any static host (GitHub Pages, Netlify, etc.).

## Before going live

This uses The Pampered Paw's name, logo, photos and text, so it should only be published with the owners' approval.

## Files

- `index.html`: page shell
- `styles.css`: styling (brand colors and fonts)
- `app.js`: business details and prices (`BUSINESS`), pages and the price estimator
- `assets/`: logo, favicon and photos from the business website
