# The Pampered Paw: website + apps (demo)

A pitch demo of one connected system for **The Pampered Paw Pet Resort & Spa** (Ada, OK):

| Who | Where | What they can do |
|---|---|---|
| **Customers** | Website + iOS/Android app | Browse services and prices, get a live estimate, create an account, add pets and vaccine dates, request boarding/daycare/cat stays with spa add-ons and shuttle, get care updates during the stay, **pay online (Square)** or at the front desk |
| **Employees** | App (or browser at the front desk) | **Today** board (arrivals, check-in/out, pick-ups, shuttle runs), **Care** checklist per pet (meals, potty, play, meds) and updates to owners, **Tasks** for the day |
| **Owner / admin** | App or browser | Dashboard (requests, occupancy, payments online vs kiosk, vaccine alerts), approve/decline bookings, record **Square kiosk** payments, clients, team and daily checklist, prices/suite counts/holiday dates |

It is all one Expo (React Native) codebase, so the website, the iPhone app and the Android app share the same screens and data.

> **Not affiliated with or approved by The Pampered Paw yet.** Branding, photos, services and prices come from thepamperedpawada.com for the pitch. Get the owners’ approval before publishing anything. Every customer, pet and employee in the demo is fictional.

## Try the demo

Sign in and tap one of the demo accounts. No password is needed.

- **Customer:** Sarah Johnson (Biscuit is staying now; Bear has daycare booked)
- **Employee:** Maddie Carter (Kennel Lead) or Tyler Nguyen
- **Owner / admin:** sees everything, and can also open the team view

Demo data is created relative to today and saved on the device. *Owner → Settings → Reset demo data* starts over.

## Run it

```bash
npm install
npx expo start          # scan the QR code with Expo Go (iOS/Android), or press w for web
npx expo export --platform web   # static website build in dist/
npx tsc --noEmit && npx expo lint
```

Store builds use EAS (`npx eas-cli@latest build --platform all`, then `eas submit`). The bundle ID and package are set to `com.pamperedpaw.app` in `app.json`. Change them to the business’s own before submitting.

## Code map

```
src/app/            routes (Expo Router)
  index, services, faq, estimate, sign-in, sign-up   public website
  customer/         customer app (tabs: Home, Book, My Pets, Account)
  staff/            employee app (tabs: Today, Care, Tasks, Me)
  admin/            owner app (tabs: Dashboard, Bookings, Clients, Team, Settings)
src/features/       screens shared across apps (booking builder, booking detail, care board…)
src/lib/            types, pricing rules, demo store, Supabase client
src/ui/             design kit, site header/footer, app shell (sidebar on desktop, tabs on phone)
supabase/schema.sql database tables + row-level security for going live
```

All pricing lives in `src/lib/pricing.ts` and the owner-editable `BusinessSettings`. The estimate, booking request and booking detail all use the same function, so they always agree.

## Going live (after the owners say yes)

1. **Supabase:** create a project, run `supabase/schema.sql`, and set `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Then re-implement the actions in `src/lib/store.tsx` against the tables (`src/lib/supabase.ts` has the client). The row-level security rules give customers only their own data, the team the operational data, and the owner staff and settings.
2. **Payments (Square):** online payments use Square Web Payments / checkout links through a Supabase Edge Function, which stores `square_payment_id`. Front-desk payments stay on their **Square kiosk**; staff tap “Record kiosk payment”, or this is automated later with Square’s Payments API webhooks.
3. **Notifications:** Expo push notifications for approvals, updates and reminders; email via Supabase.
4. **Booking software:** the business currently uses Gingr. Decide with the owners whether this replaces it or syncs with it.

## To confirm with the owners

- Number of suites of each size, and daycare capacity (placeholders: 6 × 4x6, 10 × 4x4, 6 × 2x3, 4 cat condos, 30 daycare dogs)
- Holiday-season dates (placeholders) and the 4-dog holiday price
- Shuttle and walking prices: their website lists them inconsistently in two places
- Required vaccines and how they want records submitted
- Demo pets reuse photos from their website; the live app uses photos customers upload
