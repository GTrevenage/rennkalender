// Saisonband: eine Spur pro Serie, ein Marker pro Rennwochenende (SVG).
import { esc } from '../lib/dom.js';
import { day } from '../lib/dates.js';

export function drawTimeline(svg, model, active) {
  const W = svg.clientWidth, H = svg.clientHeight;
  if (!W) return;
  const t0 = new Date(model.year, 2, 1), t1 = new Date(model.year, 11, 16);
  const L = 64, R = 10, top = 30, lane = (H - top - 10) / Math.max(active.length, 1);
  const x = (d) => L + ((d - t0) / (t1 - t0)) * (W - L - R);
  let g = '';
  for (let m = 2; m < 12; m++) {
    const xx = x(new Date(model.year, m, 1));
    g += `<line x1="${xx}" x2="${xx}" y1="${top - 6}" y2="${H}" class="grid-line"/>`;
    g += `<text x="${xx + 4}" y="${top - 12}" class="axis">${new Date(model.year, m, 1).toLocaleDateString('de-DE', { month: W < 520 ? 'narrow' : 'short' })}</text>`;
  }
  active.forEach((s, i) => {
    const y = top + lane * i + lane / 2, col = esc(model.series[s].color);
    g += `<text x="0" y="${y + 5}" class="lane">${esc(model.series[s].short)}</text><line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" class="track"/>`;
    for (const ev of model.events.filter((e) => e.series === s)) {
      const a = x(day(ev.start)), b = x(day(ev.end)), r = W < 520 ? 5 : 7;
      g += `<a href="#/rennen/${esc(ev.id)}" aria-label="${esc(ev.name)}"><rect x="${a - r}" y="${y - r}" width="${b - a + 2 * r}" height="${2 * r}" rx="${r}" fill="${col}"/></a>`;
    }
  });
  svg.innerHTML = g;
}
