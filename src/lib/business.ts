/** The Pampered Paw's details, prices and policies, taken from thepamperedpawada.com.
 *  The owner can change prices in the admin app (Settings); these are the defaults. */

export interface Suite {
  id: string;
  name: string;
  short: string;
  species: 'dog' | 'cat';
  blurb: string;
  /** How many of this suite the facility has. Placeholder until the owners confirm. */
  count: number;
  /** rates[i] = nightly price for (i + 1) pets sharing; null = not offered. */
  rates: (number | null)[];
  high: (number | null)[];
}

export interface BusinessSettings {
  name: string;
  subtitle: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  instagram: string;
  suites: Suite[];
  daycare: { full: number; half: number; capacity: number; pack10: number; pack20: number };
  baths: { upTo: number | null; short: number; long: number }[];
  spa: { nails: number; ears: number; glands: number; nailClub: number };
  shuttle: { oneWay10: number; oneWay15: number; round10: number; round15: number };
  walking: { one: number[]; two: number[] };
  training: { addon30: number; addon15: number };
  heatFee: number;
  foodPerCup: number;
  highSeason: { start: string; end: string; label: string }[];
}

export const DEFAULT_BUSINESS: BusinessSettings = {
  name: 'The Pampered Paw',
  subtitle: 'Pet Resort & Spa',
  tagline: 'Overnight Boarding. Quality Grooming. Premier Doggie Daycare. Relaxing Spa.',
  phone: '580-279-2959',
  email: 'pamperedpawada@gmail.com',
  address: '10797 State Highway 99N, Ada, OK 74820',
  instagram: 'pamperedpaw_ada',
  suites: [
    { id: '4x6', name: '4x6 Dog Suite', short: 'Our biggest suite', species: 'dog', blurb: 'Our biggest and most comfortable suite. Suitable for any sized dog!', count: 6, rates: [35, 57, 78, 102], high: [38, 60, 81, 105] },
    { id: '4x4', name: '4x4 Dog Suite', short: 'Standard suite', species: 'dog', blurb: 'Our standard suite. Comfortable, pleasant, and cozy for any sized dog!', count: 10, rates: [32, 53, 73, 96], high: [35, 57, 76, 99] },
    { id: '2x3', name: '2x3 Crate Suite', short: 'The cozy suite', species: 'dog', blurb: 'Our small suite. Suitable for mid to small sized dogs.', count: 6, rates: [29, 49, 69, null], high: [32, 53, 73, null] },
    { id: 'cat', name: 'Cat Condo', short: 'Lots of space', species: 'cat', blurb: 'A two-level spacious suite with plenty of room to jump around and sprawl out!', count: 4, rates: [20, 38], high: [20, 38] },
  ],
  daycare: { full: 20, half: 15, capacity: 30, pack10: 185, pack20: 340 },
  baths: [
    { upTo: 30, short: 10, long: 10 },
    { upTo: 60, short: 15, long: 15 },
    { upTo: 75, short: 20, long: 25 },
    { upTo: null, short: 30, long: 35 },
  ],
  spa: { nails: 15, ears: 5, glands: 5, nailClub: 100 },
  shuttle: { oneWay10: 15, oneWay15: 20, round10: 25, round15: 30 },
  walking: { one: [15, 25, 45], two: [20, 30, 50] },
  training: { addon30: 30, addon15: 20 },
  heatFee: 15,
  foodPerCup: 2,
  // Placeholder dates: the website doesn't list its high-volume season.
  highSeason: [
    { start: '2026-11-20', end: '2026-11-30', label: 'Thanksgiving' },
    { start: '2026-12-18', end: '2027-01-04', label: 'Christmas & New Year' },
    { start: '2027-03-12', end: '2027-03-21', label: 'Spring Break' },
    { start: '2027-05-28', end: '2027-05-31', label: 'Memorial Day' },
    { start: '2027-07-01', end: '2027-07-05', label: 'Fourth of July' },
  ],
};

export const HOURS = [
  { label: 'Boarding drop-off', value: 'Mon–Fri 12:00–5:45 pm · Sat–Sun 3:00–4:45 pm' },
  { label: 'Boarding pick-up', value: 'Mon–Fri 7:30 am–12:00 pm · Sat–Sun 9:00–10:15 am' },
  { label: 'Doggie daycare', value: 'Mon–Fri 7:30 am–5:45 pm' },
  { label: 'Grooming & spa', value: 'Mon–Fri 7:30 am–6:00 pm' },
];

export const SQUARE_NOTE_ONLINE = 'Square online checkout';
export const SQUARE_NOTE_KIOSK = 'Square kiosk at front desk';
