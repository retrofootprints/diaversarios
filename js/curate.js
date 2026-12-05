// Pure: pick at most 2 milestones per life year (+ a 3rd if it is a big one).
import { STAR } from './milestones.js';

export const GAP = 45;

/**
 * @param entries merged entries ({day, score, …}), any order
 * @param yearOf  function day -> life year
 * @param maxYear last life year to include
 * @returns curated entries sorted by day, each with `.year`
 */
export function curate(entries, yearOf, maxYear = 100) {
  const byYear = new Map();
  for (const e of entries) {
    const y = yearOf(e.day);
    if (y > maxYear) continue;
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y).push(e);
  }
  const out = [];
  for (const [year, list] of byYear) {
    list.sort((a, b) => b.score - a.score || a.day - b.day);
    const picks = [];
    for (const e of list) {
      if (picks.length >= 3) break;
      if (picks.some(p => Math.abs(p.day - e.day) < GAP)) continue;
      if (picks.length === 2 && e.score < STAR) continue;
      picks.push(e);
    }
    for (const p of picks) out.push({ ...p, year });
  }
  return out.sort((a, b) => a.day - b.day);
}
