import { html, raw } from '../lib/dom.js';
import { formatLong, formatSession } from '../lib/dates.js';
import { tag } from './calendar.js';

const FORMAT = { sprint: 'Sprint-Wochenende', standard: 'Klassisches Wochenende', endurance: 'Langstreckenrennen' };

const SOURCES = {
  'f1-circuits': raw('Daten: <a href="https://github.com/bacinger/f1-circuits">f1-circuits</a> (MIT-Lizenz).'),
  osm: raw('Daten: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap-Mitwirkende</a> (ODbL).'),
};

export function trackFigure(ev) {
  const s = ev.shape;
  if (!s) return html`<div class="layout empty-layout">Streckenlayout folgt</div>`;
  return html`<figure class="layout">
    <svg viewBox="${s.viewBox}" role="img" aria-label="Streckenlayout ${ev.circuitInfo.name}">
      <path class="track-edge" d="${s.d}"/>
      <path class="track-line" d="${s.d}"/>
      ${s.start ? html`<g transform="translate(${s.start.x} ${s.start.y}) rotate(${s.start.angle})"><rect class="start" x="-2" y="-9" width="4" height="18"/></g>` : ''}
    </svg>
    <figcaption>${s.borrowed ? (s.config === 'gp' ? 'Layout der Autostrecke, die Motorradvariante kann abweichen. ' : 'Layout der Motorradstrecke, die Autovariante kann abweichen. ') : ''}${s.start ? 'Markierung: Start/Ziel (ungefähr). ' : ''}${SOURCES[s.source] ?? ''}</figcaption>
  </figure>`;
}

export function detailView(model, id) {
  const ev = model.byId[id];
  if (!ev) return html`<p>Rennen nicht gefunden. <a href="#/kalender">Zurück zum Kalender</a></p>`;
  const c = ev.circuitInfo, l = ev.layoutInfo ?? {};
  const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const res = model.perSeries[ev.series].results[ev.id];

  return html`<p><a href="#/kalender">← Kalender</a></p>
  <article class="detail">
    ${tag(model, ev.series)} <span class="mute">Runde ${ev.round}</span>
    <h2>${ev.name}</h2>
    <p class="mute">${c.name}<br>${c.place}, ${c.country}</p>
    ${trackFigure(ev)}
    <dl>
      <dt>Wochenende</dt><dd>${formatLong(ev.start)} – ${formatLong(ev.end)}</dd>
      <dt>Format</dt><dd>${FORMAT[ev.format] ?? ev.format}</dd>
      <dt>Streckenlänge</dt><dd>${l.lengthKm ? l.lengthKm.toLocaleString('de-DE', { minimumFractionDigits: 3 }) + ' km' : 'folgt'}</dd>
      <dt>Kurven</dt><dd>${l.turns ?? 'folgt'}</dd>
      <dt>Ortszeit</dt><dd>${c.timezone}</dd>
      ${ev.notes.length ? html`<dt>Hinweise</dt><dd>${ev.notes.join(' · ')}</dd>` : ''}
      ${ev.sameWeekend.length ? html`<dt>Gleiches Wochenende</dt><dd>${ev.sameWeekend.map((o) => html`<a href="#/rennen/${o}">${model.series[model.byId[o].series].short}: ${model.byId[o].name}</a><br>`)}</dd>` : ''}
    </dl>
    <h3>Zeitplan</h3>
    ${ev.sessions.length
      ? html`<table><thead><tr><th>Session</th><th>Deine Zeit (${userTz})</th><th>Ortszeit</th></tr></thead><tbody>${ev.sessions.map((s) => html`<tr><td>${s.name}</td><td>${formatSession(s.start, userTz)}</td><td>${formatSession(s.start, c.timezone)}</td></tr>`)}</tbody></table>`
      : html`<p class="mute">Session-Zeiten noch nicht eingetragen.</p>`}
    <h3>Ergebnis</h3>
    ${res?.race
      ? html`<table><thead><tr><th class="n">Pos.</th><th>Fahrer</th><th>Team</th></tr></thead><tbody>${res.race.map((r) => html`<tr><td class="n">${r.classified === false ? 'DNF' : r.pos}</td><td>${r.driver ?? ''}</td><td>${r.team}</td></tr>`)}</tbody></table>`
      : html`<p class="mute">Noch kein Ergebnis.</p>`}
  </article>`;
}
