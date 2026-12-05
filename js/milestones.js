// Pure: generate scored milestone candidates for days 1 … end of life year 100.
import { AVG_YEAR } from './dates.js';

export const PLANETS = [
  { id: 'mercury', period: 87.969, color: '#c9c2b8' },
  { id: 'venus', period: 224.701, color: '#f6cf86' },
  { id: 'earth', period: AVG_YEAR, color: '#5fb8ff' },
  { id: 'mars', period: 686.98, color: '#ff6b4a' },
  { id: 'jupiter', period: 4332.59, color: '#e3ad74' },
  { id: 'saturn', period: 10759.22, color: '#f3dc9a' },
  { id: 'uranus', period: 30688.5, color: '#8fe3ec' },
];
export const period = id => PLANETS.find(p => p.id === id).period;

export const STAR = 70;
export const CATEGORY = { days100: 'thousands', half: 'thousands', thousand: 'thousands', seqUp: 'sequences', seqDown: 'sequences', repdigit: 'sequences', planet: 'planets', align: 'planets' };

// ---- Alignments -------------------------------------------------------------

/** Angle in degrees [0,360) of a planet on a given day; everyone starts at 0. */
export const angle = (day, per) => ((day / per) % 1) * 360;

/** Smallest arc (degrees) containing every angle. */
export function arcSpan(angles) {
  const a = [...angles].sort((x, y) => x - y);
  let gap = 360 - a[a.length - 1] + a[0];
  for (let i = 1; i < a.length; i++) gap = Math.max(gap, a[i] - a[i - 1]);
  return 360 - gap;
}

/** Largest distance (degrees) of any angle from 0° (the birth position). */
export const maxFromZero = angles => Math.max(...angles.map(a => Math.min(a, 360 - a)));

/**
 * Days in [from,to] where the metric hits a local minimum below `limit`.
 * The cluster right after birth (before planets first spread past 90°) is skipped.
 */
export function alignmentEpisodes(ids, metric, limit, from = 1, to = 36600) {
  const pers = ids.map(period);
  const m = d => metric(pers.map(p => angle(d, p)));
  let d = from;
  while (d <= to && m(d) <= 90) d++;
  const out = [];
  let best = null;
  for (; d <= to; d++) {
    const v = m(d);
    if (v < limit) { if (!best || v < best.value) best = { day: d, value: v }; }
    else if (best) { out.push(best); best = null; }
  }
  if (best) out.push(best);
  return out;
}

/** The single best day (lowest metric) after the birth cluster. */
export function bestAlignment(ids, metric, to = 36600) {
  return alignmentEpisodes(ids, metric, 360, 1, to).reduce((a, b) => (b.value < a.value ? b : a));
}

const INNER = ['mercury', 'venus', 'earth', 'mars'];
export const ALIGN = {
  birthSky: { ids: INNER, ...bestAlignment(INNER, maxFromZero), score: 75 },
  grand: { ids: INNER, ...bestAlignment(INNER, arcSpan), score: 88 },
  five: { ids: [...INNER, 'jupiter'], ...bestAlignment([...INNER, 'jupiter'], arcSpan), score: 70 },
};

// ---- Candidates -------------------------------------------------------------

function planetScore(id, n) {
  switch (id) {
    case 'mercury': return n === 1 ? 40 : n % 100 === 0 ? 60 : 0;
    case 'venus': return n === 1 ? 40 : n % 50 === 0 ? 55 : n % 10 === 0 ? 35 : 0;
    case 'mars': return n === 1 ? 40 : n % 10 === 0 ? 58 : 0;
    case 'jupiter': return 72;
    case 'saturn': return 92;
    case 'uranus': return 96;
    default: return 0;
  }
}

/** All raw candidates with 1 <= day <= maxDay. */
export function candidates(maxDay) {
  const out = [];
  const add = (day, kind, score, extra = {}) => {
    if (day >= 1 && day <= maxDay) out.push({ day, kind, score, key: extra.key ?? kind, ...extra });
  };
  add(100, 'days100', 70);
  for (let d = 500; d <= maxDay; d += 1000) add(d, 'half', d < 10000 ? 30 : 12);
  for (let d = 1000; d <= maxDay; d += 1000) add(d, 'thousand', d % 10000 === 0 ? 100 : d % 5000 === 0 ? 80 : 50);
  for (const len of [4, 5]) {
    for (let a = 1; a + len - 1 <= 9; a++) {
      let up = '', dn = '';
      for (let i = 0; i < len; i++) { up += a + i; dn += a + len - 1 - i; }
      add(+up, 'seqUp', len === 4 ? 62 : 95);
      add(+dn, 'seqDown', len === 4 ? 45 : 85);
    }
  }
  for (let k = 1; k <= 9; k++) { add(1111 * k, 'repdigit', 55); add(11111 * k, 'repdigit', 90); }
  for (const p of PLANETS) {
    if (p.id === 'earth') continue;
    for (let n = 1; n * p.period <= maxDay + 1; n++) {
      const s = planetScore(p.id, n);
      if (s) add(Math.round(n * p.period), 'planet', s, { n, planet: p.id, key: 'planet.' + p.id });
    }
  }
  for (const [id, a] of Object.entries(ALIGN)) add(a.day, 'align', a.score, { align: id, key: 'align.' + id });
  return out.sort((a, b) => a.day - b.day || b.score - a.score);
}

/**
 * Merge candidates that share a day. Returns entries
 * { day, items: [candidate…], score, cats: Set, star }.
 * Only candidates from enabled categories are kept (cats = {thousands,sequences,planets}).
 */
export function mergeByDay(list, cats = null) {
  const m = new Map();
  for (const c of list) {
    if (cats && !cats[CATEGORY[c.kind]]) continue;
    const e = m.get(c.day);
    if (e) e.items.push(c);
    else m.set(c.day, { day: c.day, items: [c] });
  }
  return [...m.values()].map(e => {
    e.items.sort((a, b) => b.score - a.score);
    const max = e.items[0].score;
    e.score = e.items.length > 1 ? max + 5 : max;
    e.star = e.score >= STAR;
    e.cats = new Set(e.items.map(c => CATEGORY[c.kind]));
    return e;
  }).sort((a, b) => a.day - b.day);
}
