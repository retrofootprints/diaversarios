// Formats a curated entry the way Appendix A in PLAN.md writes it.
const ORD = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const CAP = s => s[0].toUpperCase() + s.slice(1);
const ALIGN = { birthSky: 'Back to your birth sky', grand: 'Grand alignment', five: 'Five-planet line-up' };
export function appendixLabel(e) {
  const c = e.items[0];
  const text = c.kind === 'days100' ? '100 days'
    : c.kind === 'planet' ? `${ORD(c.n)} ${CAP(c.planet)}`
    : c.kind === 'align' ? ALIGN[c.align]
    : c.day.toLocaleString('en-GB');
  return (e.star ? '★' : '') + text;
}
export function byYear(curated, maxYear = 100) {
  const out = {};
  for (let y = 0; y <= maxYear; y++) {
    const s = curated.filter(e => e.year === y).map(appendixLabel).join(' · ');
    out[y] = s || '—';
  }
  return out;
}
