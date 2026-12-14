# Pampered Paws 🐾

A booking and management app for a local dog boarding business.

## What it does

**For customers**
- Home page with services, prices, vaccination requirements and contact details
- Online booking requests for overnight boarding or daycare, with multiple dogs, extras (bath, extra walks, medication) and a live price estimate
- Availability check against kennel capacity
- "Check my booking" lookup by reference number (e.g. `PP-7KQ2MX`)

**For staff** (click **Staff** in the header — default PIN `1234`)
- **Today**: dogs in house, today's arrivals and departures with one-click check-in/out, and a printable care sheet with feeding/medication notes
- **Bookings**: search and filter, confirm or decline requests, mark as paid, private staff notes, one-tap email/text to the owner, CSV export
- **Calendar**: month view showing how full each day is, with capacity warnings
- **Settings**: business details, prices, capacity, multi-dog discount, staff PIN, backup/restore, demo data

## Running it

No install or build step. Open `index.html` in a browser, or host the folder on any static host (GitHub Pages, Netlify, etc.).

## Important limitation (prototype)

Data is stored in the browser's `localStorage`. That means bookings made on a customer's phone **are not visible** on the staff computer, and the PIN is not real security. It's ideal for trying out the workflow, or for staff using it on a single front-desk computer. To take real online bookings from customers, the next step is adding a shared backend (e.g. Supabase or Firebase) with proper staff logins and email notifications.

## Files

- `index.html` – page shell
- `styles.css` – styling
- `app.js` – all app logic (routing, booking, pricing, staff dashboard)
