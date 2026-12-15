import type { BusinessSettings, Suite } from './business';
import { addDays, diffDays, fmtMoney, isWeekend, plural } from './dates';
import type { Booking, BookingStatus, Pet, ServiceType, Shuttle, SpaAddOns } from './types';

/** The parts of a booking that affect price. */
export interface StayDraft {
  service: ServiceType;
  suite: string | null;
  share: boolean;
  daycareType: 'full' | 'half';
  start: string;
  end: string;
  spa: Record<string, SpaAddOns>;
  inHeat: string[];
  shuttle: Shuttle;
  houseFood: boolean;
}

export const isStay = (b: { service: ServiceType }) => b.service === 'boarding' || b.service === 'cat';

export const SERVICE_NAMES: Record<ServiceType, string> = {
  boarding: 'Dog boarding',
  cat: 'Cat boarding',
  daycare: 'Doggie daycare',
};

export const STATUS_LABELS: Record<BookingStatus, string> = {
  requested: 'Requested',
  approved: 'Approved',
  declined: 'Declined',
  'checked-in': 'Checked in',
  'checked-out': 'Checked out',
  cancelled: 'Cancelled',
};

/** Nights for boarding, weekdays for daycare. */
export function billedDates(b: Pick<StayDraft, 'service' | 'start' | 'end'>): string[] {
  if (!b.start || !b.end) return [];
  const out: string[] = [];
  if (isStay(b)) {
    for (let i = 0; i < diffDays(b.start, b.end); i++) out.push(addDays(b.start, i));
  } else {
    for (let i = 0; i <= diffDays(b.start, b.end); i++) {
      const d = addDays(b.start, i);
      if (!isWeekend(d)) out.push(d);
    }
  }
  return out;
}

export function occupiesDate(b: Pick<StayDraft, 'service' | 'start' | 'end'>, date: string) {
  if (isStay(b)) return b.start <= date && date < b.end;
  return b.start <= date && date <= b.end && !isWeekend(date);
}

export function isHighSeason(date: string, s: BusinessSettings) {
  return s.highSeason.some((r) => r.start <= date && date <= r.end);
}

export function getSuite(s: BusinessSettings, id: string | null): Suite | undefined {
  return s.suites.find((x) => x.id === id);
}

export function bathPrice(pet: Pick<Pet, 'weight' | 'coat'>, s: BusinessSettings): number | null {
  const w = Number(pet.weight);
  if (!w) return null;
  const tier = s.baths.find((t) => t.upTo == null || w <= t.upTo)!;
  return pet.coat === 'long' ? tier.long : tier.short;
}

export interface QuoteLine {
  label: string;
  amount: number;
}
export interface Quote {
  lines: QuoteLine[];
  notes: string[];
  total: number;
  units: number;
}

export function quote(b: StayDraft, pets: Pet[], s: BusinessSettings): Quote {
  const lines: QuoteLine[] = [];
  const notes: string[] = [];
  const dates = billedDates(b);
  const n = pets.length || 1;
  const word = b.service === 'cat' ? (n === 1 ? 'cat' : 'cats') : n === 1 ? 'dog' : 'dogs';

  if (isStay(b)) {
    const suite = getSuite(s, b.suite);
    if (suite && dates.length) {
      const high = dates.filter((d) => isHighSeason(d, s)).length;
      const reg = dates.length - high;
      let rate: number | null;
      let hRate: number | null;
      let label: string;
      if (b.share || n === 1) {
        rate = suite.rates[n - 1] ?? null;
        hRate = suite.high[n - 1] ?? rate;
        label = n === 1 ? suite.name : `${suite.name} · ${n} ${word} sharing`;
      } else {
        rate = (suite.rates[0] ?? 0) * n;
        hRate = (suite.high[0] ?? suite.rates[0] ?? 0) * n;
        label = `${n} × ${suite.name}`;
      }
      if (rate == null) notes.push(`${suite.name} doesn't fit ${n} ${word} sharing.`);
      else {
        if (reg) lines.push({ label: `${label} · ${plural(reg, 'night')} × ${fmtMoney(rate)}`, amount: reg * rate });
        if (high && hRate != null) lines.push({ label: `${label} · ${plural(high, 'holiday night')} × ${fmtMoney(hRate)}`, amount: high * hRate });
      }
    }
  } else if (dates.length) {
    const rate = b.daycareType === 'half' ? s.daycare.half : s.daycare.full;
    lines.push({
      label: `${b.daycareType === 'half' ? 'Half' : 'Full'}-day daycare · ${plural(dates.length, 'day')} × ${fmtMoney(rate)}${n > 1 ? ` × ${n} dogs` : ''}`,
      amount: rate * dates.length * n,
    });
  }

  if (b.service !== 'cat') {
    pets.forEach((p) => {
      const spa = b.spa[p.id] || {};
      if (spa.bath) {
        const bp = bathPrice(p, s);
        if (bp == null) notes.push(`Add ${p.name}'s weight to price their bath.`);
        else lines.push({ label: `${p.name}: bath (${p.coat} coat)`, amount: bp });
      }
      if (spa.nails) lines.push({ label: `${p.name}: nail trim`, amount: s.spa.nails });
      if (spa.ears) lines.push({ label: `${p.name}: ear cleaning`, amount: s.spa.ears });
      if (spa.glands) lines.push({ label: `${p.name}: anal glands`, amount: s.spa.glands });
      if (b.inHeat.includes(p.id) && dates.length)
        lines.push({ label: `${p.name}: in-heat care · ${plural(dates.length, 'day')} × ${fmtMoney(s.heatFee)}`, amount: s.heatFee * dates.length });
    });
  }

  if (b.shuttle.type !== 'none') {
    if (b.shuttle.distance === 'far') notes.push('Pet shuttle over 15 miles: priced by phone.');
    else {
      const round = b.shuttle.type === 'round';
      const near = b.shuttle.distance === '10';
      const price = round ? (near ? s.shuttle.round10 : s.shuttle.round15) : near ? s.shuttle.oneWay10 : s.shuttle.oneWay15;
      const trips = b.service === 'daycare' ? Math.max(dates.length, 1) : 1;
      lines.push({
        label: `Pet shuttle · ${round ? 'round trip' : 'one way'} (${near ? 'within 10' : '10–15'} mi)${trips > 1 ? ` × ${trips} days` : ''}`,
        amount: price * trips,
      });
    }
  }
  if (b.houseFood) notes.push(`In-house food is billed at ${fmtMoney(s.foodPerCup)} per cup.`);

  const total = Math.round(lines.reduce((t, l) => t + l.amount, 0) * 100) / 100;
  return { lines, notes, total, units: dates.length };
}

export function paidAmount(b: Booking) {
  return b.payments.reduce((t, p) => t + p.amount, 0);
}
export function balanceDue(b: Booking) {
  return Math.max(0, Math.round((b.total - paidAmount(b)) * 100) / 100);
}

/** Bookings that hold a spot. */
export const HOLDS_SPOT: BookingStatus[] = ['approved', 'checked-in'];

export function suitesUsed(bookings: Booking[], suiteId: string, date: string, excludeId?: string) {
  return bookings
    .filter((b) => HOLDS_SPOT.includes(b.status) && isStay(b) && b.suite === suiteId && b.id !== excludeId && occupiesDate(b, date))
    .reduce((n, b) => n + (b.share ? 1 : b.petIds.length), 0);
}
export function daycareCount(bookings: Booking[], date: string, excludeId?: string) {
  return bookings
    .filter((b) => HOLDS_SPOT.includes(b.status) && b.service === 'daycare' && b.id !== excludeId && occupiesDate(b, date))
    .reduce((n, b) => n + b.petIds.length, 0);
}

/** First date the stay would not fit, or null. */
export function capacityProblem(draft: StayDraft & { petIds: string[] }, bookings: Booking[], s: BusinessSettings, excludeId?: string) {
  for (const d of billedDates(draft)) {
    if (isStay(draft)) {
      const suite = getSuite(s, draft.suite);
      const need = draft.share ? 1 : draft.petIds.length;
      if (suite && suitesUsed(bookings, suite.id, d, excludeId) + need > suite.count) return d;
    } else if (daycareCount(bookings, d, excludeId) + draft.petIds.length > s.daycare.capacity) return d;
  }
  return null;
}

/** Drop-off / pick-up windows from the website. */
export function hoursNotes(b: Pick<StayDraft, 'service' | 'start' | 'end'>): string[] {
  if (!b.start || !b.end) return [];
  if (!isStay(b)) return ['Daycare is open Monday–Friday, 7:30 am–5:45 pm. Full day is 5+ hours.'];
  return [
    isWeekend(b.start)
      ? 'Weekend drop-off is 3:00–4:45 pm. Morning weekend drop-offs are charged an extra night.'
      : 'Weekday drop-off is 12:00–5:45 pm.',
    isWeekend(b.end) ? 'Weekend pick-up is 9:00–10:15 am.' : 'Weekday pick-up is 7:30 am–12:00 pm.',
    'Drop-off or pick-up outside these windows adds a daycare charge.',
  ];
}

/** Vaccines that are missing or expire before `by`. */
export function vaccineProblems(pet: Pet, by: string): string[] {
  if (pet.species === 'cat') return pet.vaccines.rabies && pet.vaccines.rabies >= by ? [] : ['Rabies'];
  const out: string[] = [];
  const v = pet.vaccines;
  if (!v.rabies || v.rabies < by) out.push('Rabies');
  if (!v.distemper || v.distemper < by) out.push('Distemper');
  if (!v.bordetella || v.bordetella < by) out.push('Bordetella');
  return out;
}
