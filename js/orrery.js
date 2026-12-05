// SVG "orrery": each planet at its current point in its own year. Everyone starts at the top.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * @param svg     <svg> element (sized by CSS)
 * @param day     days since birth (may be fractional)
 * @param planets [{ name, period, color }]
 */
export function drawOrrery(svg, day, planets) {
  const W = svg.clientWidth, H = svg.clientHeight;
  if (!W || !H) return;
  const now = Math.max(0, day);
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 16, r0 = R * 0.2, stepR = (R - r0) / (planets.length - 1);
  let s = `<defs><radialGradient id="sg"><stop offset="0" stop-color="#fff6c8"/><stop offset=".6" stop-color="#ffd23f"/><stop offset="1" stop-color="#ffb21f"/></radialGradient></defs>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r0 * 0.55}" fill="#ffd23f" opacity=".18"/><circle cx="${cx}" cy="${cy}" r="${r0 * 0.38}" fill="url(#sg)"/>`;
  s += `<line x1="${cx}" y1="${cy - r0 * 0.5}" x2="${cx}" y2="${cy - R - 8}" stroke="#fff" stroke-opacity=".28" stroke-dasharray="2 4"/>`;
  planets.forEach(({ name, period, color }, i) => {
    const r = r0 + i * stepR, f = (now / period) % 1, a = f * 2 * Math.PI - Math.PI / 2;
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a), pr = Math.max(4, Math.min(11, R * 0.02 + i * 0.9));
    s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".22"/>`;
    if (f > 0.002) s += `<path d="M${cx} ${cy - r} A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${x} ${y}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" opacity=".9"/>`;
    s += `<circle cx="${x}" cy="${y}" r="${pr + 3}" fill="#0b1040" opacity=".35"/><circle cx="${x}" cy="${y}" r="${pr}" fill="${color}"><title>${esc(name)}</title></circle>`;
  });
  svg.innerHTML = s;
}

/** Whole planet-years completed and percent of the way to the next planet birthday. */
export const planetAge = (day, period) => ({ years: Math.floor(Math.max(0, day) / period), pct: Math.floor(((Math.max(0, day) / period) % 1) * 100) });
