/** Who is arriving, leaving and staying today: shared by the employee and owner apps. */
import { occupiesDate } from '@/lib/pricing';
import type { Booking } from '@/lib/types';

export function todayBoard(bookings: Booking[], t: string) {
  const arrivals = bookings.filter((b) => b.status === 'approved' && b.start <= t && b.end >= t).sort((a, b) => a.start.localeCompare(b.start));
  const departures = bookings.filter((b) => b.status === 'checked-in' && b.end <= t);
  const inHouse = bookings.filter((b) => b.status === 'checked-in');
  const checkedOutToday = bookings.filter((b) => b.status === 'checked-out' && b.end === t);
  const shuttle = [
    ...bookings.filter((b) => ['approved', 'checked-in'].includes(b.status) && b.start === t && ['to', 'round'].includes(b.shuttle.type)).map((b) => ({ b, leg: 'Pick up from home' as const })),
    ...bookings.filter((b) => ['approved', 'checked-in'].includes(b.status) && b.end === t && ['from', 'round'].includes(b.shuttle.type)).map((b) => ({ b, leg: 'Drop off at home' as const })),
  ];
  const tonight = bookings.filter((b) => ['approved', 'checked-in'].includes(b.status) && b.service !== 'daycare' && b.start <= t && b.end > t);
  const daycare = bookings.filter((b) => ['approved', 'checked-in'].includes(b.status) && b.service === 'daycare' && occupiesDate(b, t));
  return { arrivals, departures, inHouse, checkedOutToday, shuttle, tonight, daycare };
}
