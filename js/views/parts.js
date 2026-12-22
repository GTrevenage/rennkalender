// Kleine Bausteine, die mehrere Ansichten verwenden.
import { html } from '../lib/dom.js';

// CSS-Variablen einer Serie: --c = Serienfarbe, --on = Schriftfarbe darauf
export const seriesVars = (info) => `--c:${info.color};--on:${info.onColor}`;

export const tag = (model, s) => html`<span class="tag" style="${seriesVars(model.series[s])}">${model.series[s].short}</span>`;

// Rundennummer im Kreis, wie eine Startnummer
export const roundel = (n, cls = '') => html`<span class="roundel ${cls}" aria-label="Runde ${n}">${n}</span>`;

export const miniTrack = (ev) => ev.shape
  ? html`<svg class="mini" viewBox="${ev.shape.viewBox}" aria-hidden="true"><path d="${ev.shape.d}"/></svg>`
  : html`<span class="mini"></span>`;

// Strecke groß: schwarzer Rand, Innenlinie in Serienfarbe, optional Start/Ziel-Strich
export const bigTrack = (ev, withStart = false) => {
  const s = ev.shape;
  if (!s) return html`<p class="mute">Streckenlayout folgt</p>`;
  return html`<svg class="track" viewBox="${s.viewBox}" role="img" aria-label="Streckenlayout ${ev.circuitInfo.name}">
    <path class="track-edge" d="${s.d}"/><path class="track-line" d="${s.d}"/>
    ${withStart && s.start ? html`<g transform="translate(${s.start.x} ${s.start.y}) rotate(${s.start.angle})"><rect class="start" x="-3" y="-13" width="6" height="26"/></g>` : ''}
  </svg>`;
};

export const formatKm = (km) => (km ? `${km.toLocaleString('de-DE', { minimumFractionDigits: 3 })} km` : 'folgt');

export const seriesChips = (model, active) => html`<div class="chips" role="group" aria-label="Serien ein- und ausblenden">
  ${Object.entries(model.perSeries).map(([s]) => html`<button type="button" class="chip" data-s="${s}" aria-pressed="${active.includes(s)}" style="${seriesVars(model.series[s])}"><i></i>${model.series[s].name}</button>`)}</div>`;
