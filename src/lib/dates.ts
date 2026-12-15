/** Dates are YYYY-MM-DD strings; arithmetic is done in UTC so time zones never shift a day. */

export function toDate(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function toStr(d: Date) {
  return d.toISOString().slice(0, 10);
}
export function todayStr() {
  const n = new Date();
  return toStr(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())));
}
export function addDays(s: string, n: number) {
  const d = toDate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return toStr(d);
}
export function diffDays(a: string, b: string) {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86400000);
}
export function dow(s: string) {
  return toDate(s).getUTCDay();
}
export function isWeekend(s: string) {
  const d = dow(s);
  return d === 0 || d === 6;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Mon, Jan 11" — formatted by hand so it is identical on iOS, Android and web. */
export function fmtDate(s: string, opts: { year?: boolean; long?: boolean } = {}) {
  if (!s) return '';
  const d = toDate(s);
  const day = opts.long ? DAYS_LONG[d.getUTCDay()] : DAYS[d.getUTCDay()];
  const mon = opts.long ? MONTHS_LONG[d.getUTCMonth()] : MONTHS[d.getUTCMonth()];
  return `${day}, ${mon} ${d.getUTCDate()}${opts.year ? `, ${d.getUTCFullYear()}` : ''}`;
}
export function fmtRange(start: string, end: string) {
  return start === end ? fmtDate(start) : `${fmtDate(start)} → ${fmtDate(end)}`;
}
export function monthTitle(year: number, month: number) {
  return `${MONTHS_LONG[month]} ${year}`;
}
export function fmtTime(iso: string) {
  const d = new Date(iso);
  let h = d.getHours();
  const m = d.getMinutes();
  const ap = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
}
export function fmtMoney(n: number) {
  const [whole, cents] = Math.abs(Number(n || 0)).toFixed(2).split('.');
  return (n < 0 ? '−$' : '$') + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (cents === '00' ? '' : '.' + cents);
}
export function plural(n: number, one: string, many?: string) {
  return `${n} ${n === 1 ? one : many ?? one + 's'}`;
}
export const WEEKDAYS_SHORT = DAYS;
