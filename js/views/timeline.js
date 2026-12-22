// Saisonband: eine Spur pro Serie, ein Kästchen pro Rennwochenende (SVG).
import { esc } from '../lib/dom.js';
import { day } from '../lib/dates.js';

export function drawTimeline(svg, model, active) {
  const W = svg.clientWidth, H = svg.clientHeight;
  if (!W) return;
  const small = W < 600;
  const t0 = new Date(model.year, 2, 1), t1 = new Date(model.year, 11, 16);
  const L = small ? 62 : 90, R = 12, top = 28, lane = (H - top - 2) / Math.max(active.length, 1);
  const x = (d) => L + ((d - t0) / (t1 - t0)) * (W - L - R);
  let g = '';
  for (let m = 2; m < 12; m++) {
    const d = new Date(model.year, m, 1);
    g += `<text x="${x(d)}" y="18" class="axis">${d.toLocaleDateString('de-DE', { month: small ? 'narrow' : 'short' })}</text>`;
  }
  const now = new Date();
  active.forEach((s, i) => {
    const y = top + lane * i, half = small ? 4 : 7;
    g += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" class="rule"/><text x="0" y="${y + lane / 2 + 6}" class="lane">${esc(model.series[s].short)}</text>`;
    for (const ev of model.events.filter((e) => e.series === s)) {
      const a = x(day(ev.start)), b = Math.max(x(day(ev.end)), a + 2 * half - 2);
      g += `<a href="#/rennen/${esc(ev.id)}" aria-label="${esc(ev.name)}"><title>${esc(ev.name)}</title>
        <rect x="${a - 2}" y="${y}" width="${b - a + 4}" height="${lane}" fill="transparent"/>
        <rect x="${a}" y="${y + 7}" width="${b - a}" height="${lane - 14}" class="box${day(ev.end) < now ? ' past' : ''}" fill="${esc(model.series[s].color)}"/></a>`;
    }
  });
  g += `<line x1="0" x2="${W}" y1="${H - 2}" y2="${H - 2}" class="rule"/>`;
  if (now > t0 && now < t1) g += `<line x1="${x(now)}" x2="${x(now)}" y1="${top - 4}" y2="${H - 2}" class="now"/>`;
  svg.innerHTML = g;
}
