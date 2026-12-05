// Pure date math. Every date is a UTC-midnight timestamp so DST never shifts a day.
export const MS_DAY = 86_400_000;
export const AVG_YEAR = 365.2425;

const RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parse YYYY-MM-DD into {y,m,d}, or null if it is not a real calendar date. */
export function parseISO(s) {
  const r = RE.exec(String(s ?? '').trim());
  if (!r) return null;
  const y = +r[1], m = +r[2], d = +r[3];
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null;
  return { y, m, d };
}

export const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const daysInMonth = (y, m) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

/** UTC midnight timestamp of an ISO date (throws on invalid input). */
export function toUTC(s) {
  const p = parseISO(s);
  if (!p) throw new RangeError('Invalid date: ' + s);
  return Date.UTC(p.y, p.m - 1, p.d);
}

/** The user's local calendar date, as a UTC midnight timestamp. */
export function todayUTC(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

export const isoOf = t => new Date(t).toISOString().slice(0, 10);
export const compactOf = t => isoOf(t).replace(/-/g, '');

/** Days since birth. Day 0 is the birth date. */
export const dayNumber = (birthUTC, today) => Math.round((today - birthUTC) / MS_DAY);
/** UTC timestamp of day n of a life. */
export const dateOfDay = (birthUTC, n) => birthUTC + n * MS_DAY;

/**
 * Validate a birthdate. Returns null when fine, else 'invalid' | 'future' | 'tooOld'.
 */
export function validateBirth(s, today = todayUTC()) {
  const p = parseISO(s);
  if (!p) return 'invalid';
  if (p.y < 1900) return 'tooOld';
  if (Date.UTC(p.y, p.m - 1, p.d) > today) return 'future';
  return null;
}

/** UTC timestamp of the k-th Earth birthday. Feb 29 births use Feb 28 in common years. */
export function birthdayUTC(birthISO, k) {
  const p = parseISO(birthISO);
  const y = p.y + k;
  const d = p.m === 2 && p.d === 29 && !isLeap(y) ? 28 : p.d;
  return Date.UTC(y, p.m - 1, d);
}

/** Day number of the k-th birthday. */
export const birthdayDay = (birthISO, k) => dayNumber(toUTC(birthISO), birthdayUTC(birthISO, k));

/**
 * Returns a function day -> life year. Life year k runs from the k-th birthday
 * (inclusive) to the (k+1)-th (exclusive). Without a birthdate, average years are used.
 */
export function lifeYearFn(birthISO) {
  if (!birthISO) return day => Math.floor(day / AVG_YEAR);
  const starts = [];
  for (let k = 0; k <= 102; k++) starts.push(birthdayDay(birthISO, k));
  return day => {
    let k = Math.max(0, Math.min(101, Math.floor(day / AVG_YEAR)));
    while (k > 0 && starts[k] > day) k--;
    while (k < 102 && starts[k + 1] <= day) k++;
    return k;
  };
}

/** Last day number inside life year 100. */
export const lastDay = birthISO => (birthISO ? birthdayDay(birthISO, 101) : Math.ceil(101 * AVG_YEAR)) - 1;

/** Age in (average) years, for display. */
export const ageYears = day => day / AVG_YEAR;
