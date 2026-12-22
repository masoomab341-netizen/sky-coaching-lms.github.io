// Date helpers. All dates are stored as local "YYYY-MM-DD" strings
// so they survive JSON/LocalStorage without timezone surprises.

const pad = (n) => String(n).padStart(2, '0');

export function toISO(date) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISO(iso) {
  if (!iso) return null;
  if (iso instanceof Date) return new Date(iso.getFullYear(), iso.getMonth(), iso.getDate());
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function todayISO() {
  return toISO(new Date());
}

export function addDays(iso, days) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

/** Add months while clamping the day (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(iso, months) {
  const d = parseISO(iso);
  const day = d.getDate();
  const target = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return toISO(target);
}

/** Whole days from a to b (b - a). */
export function diffDays(a, b) {
  const ms = parseISO(b) - parseISO(a);
  return Math.round(ms / 86400000);
}

export function monthKey(iso) {
  return String(iso).slice(0, 7);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function monthLabel(key, full = false) {
  if (!key) return '—';
  const [y, m] = key.split('-').map(Number);
  return `${(full ? MONTHS_FULL : MONTHS)[m - 1]} ${y}`;
}

export function formatDate(iso, opts = {}) {
  if (!iso) return '—';
  const d = parseISO(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const day = pad(d.getDate());
  const mon = MONTHS[d.getMonth()];
  return opts.short ? `${day} ${mon}` : `${day} ${mon} ${d.getFullYear()}`;
}

export function formatDateTime(isoDateTime) {
  if (!isoDateTime) return '—';
  const d = new Date(isoDateTime);
  return `${formatDate(toISO(d))}, ${d.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })}`;
}

export function longToday() {
  return new Date().toLocaleDateString('en-PK', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function isBetween(iso, from, to) {
  if (!iso) return false;
  const v = String(iso).slice(0, 10);
  return (!from || v >= from) && (!to || v <= to);
}

export function startOfMonth(iso = todayISO()) {
  return `${monthKey(iso)}-01`;
}

export function endOfMonth(iso = todayISO()) {
  const d = parseISO(iso);
  return toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

/** Returns the last `count` month keys ending with the month of `iso`. */
export function lastMonths(count, iso = todayISO()) {
  const keys = [];
  for (let i = count - 1; i >= 0; i -= 1) keys.push(monthKey(addMonths(startOfMonth(iso), -i)));
  return keys;
}

export const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const WEEK_DAYS_FULL = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };

export function todayDayCode() {
  return WEEK_DAYS[(new Date().getDay() + 6) % 7];
}

export function timeToMinutes(t) {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

export function formatTime(t) {
  if (!t) return '—';
  const [h, m] = t.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${pad(m)} ${suffix}`;
}
