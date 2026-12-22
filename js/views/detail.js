// Detailseite eines Rennens: Kopf, großes Layout mit Infospalte, Zeitplan, Ergebnis.
import { html, raw } from '../lib/dom.js';
import { countdown, formatLong, formatRange, formatSession, today, utcOffset } from '../lib/dates.js';
import { weekendPlan } from '../lib/weekend.js';
import { bigTrack, formatKm, roundel, seriesVars, tag } from './parts.js';

const FORMAT = { sprint: 'Sprint', standard: 'Klassisch', endurance: 'Langstrecke' };

const SOURCES = {
  'f1-circuits': raw('Daten: <a href="https://github.com/bacinger/f1-circuits">f1-circuits</a> (MIT-Lizenz).'),
  osm: raw('Daten: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap-Mitwirkende</a> (ODbL).'),
};

function trackCaption(ev) {
  const s = ev.shape;
  if (!s) return '';
  const hint = !s.borrowed ? '' : s.config === 'gp'
    ? 'Layout der Autostrecke, die Motorradvariante kann abweichen. '
    : 'Layout der Motorradstrecke, die Autovariante kann abweichen. ';
  return html`<figcaption>${hint}${s.start ? 'Querstrich: Start/Ziel (ungefähr). ' : ''}${SOURCES[s.source] ?? ''}</figcaption>`;
}

function schedule(ev) {
  const c = ev.circuitInfo;
  if (ev.sessions.length) {
    const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return html`<div class="scroll"><table><thead><tr><th>Session</th><th>Deine Zeit</th><th>Ortszeit</th></tr></thead>
      <tbody>${ev.sessions.map((s) => html`<tr><td><b>${s.name}</b></td><td>${formatSession(s.start, userTz)}</td><td>${formatSession(s.start, c.timezone)}</td></tr>`)}</tbody></table></div>`;
  }
  const plan = weekendPlan(ev);
  if (!plan.length) return html`<p class="empty">Der Zeitplan folgt.</p>`;
  return html`<div class="scroll"><table><thead><tr><th>Tag</th><th>Session</th><th>Uhrzeit</th></tr></thead>
    <tbody>${plan.map((s) => html`<tr><td class="big">${s.day}</td><td><b>${s.name}</b></td><td class="mute">folgt</td></tr>`)}</tbody></table></div>`;
}

// Ergebnis des Hauptrennens; bei Serien mit Klassen (WEC) eine Tabelle pro Klasse
function resultTables(model, ev, race) {
  const teams = model.perSeries[ev.series].teams;
  const name = Object.fromEntries(teams.map((t) => [t.id, t.name]));
  const teamClass = Object.fromEntries(teams.map((t) => [t.id, t.class]));
  const classes = model.series[ev.series].classes;
  const groups = classes
    ? Object.entries(classes).map(([k, c]) => [c.name, race.filter((r) => (r.class ?? teamClass[r.team]) === k)]).filter(([, l]) => l.length)
    : [[null, race]];
  return groups.map(([title, list]) => html`${title ? html`<h3>${title}</h3>` : ''}
    <div class="scroll"><table><thead><tr><th class="n">Pos.</th>${classes ? html`<th>Auto</th>` : ''}<th>Fahrer</th><th>Team</th></tr></thead>
    <tbody>${[...list].sort((a, b) => a.pos - b.pos).map((r) => html`<tr><td class="n">${r.classified === false ? 'DNF' : r.pos}</td>${classes ? html`<td>${r.car ?? ''}</td>` : ''}<td>${(r.drivers ?? [r.driver]).filter(Boolean).join(' / ')}</td><td>${name[r.team] ?? r.team}</td></tr>`)}</tbody></table></div>`);
}

export function detailView(model, id) {
  const ev = model.byId[id];
  if (!ev) return html`<p class="empty">Rennen nicht gefunden. <a href="#/kalender">Zurück zum Kalender</a></p>`;
  const c = ev.circuitInfo, l = ev.layoutInfo ?? {};
  const res = model.perSeries[ev.series].results[ev.id];
  const total = model.perSeries[ev.series].calendar.length;
  const notes = [...ev.notes, c.note].filter(Boolean);
  const over = ev.end < today();

  return html`<article class="detail" style="${seriesVars(model.series[ev.series])}">
    <a class="back" href="#/kalender">← Programm</a>
    <header class="detail-head">
      <div>
        <div class="kicker">${roundel(ev.round)}${tag(model, ev.series)}<span>Runde ${ev.round} von ${total}</span>
          ${ev.status === 'tentative' ? html`<span class="stamp">Unter Vorbehalt</span>` : ''}${ev.status === 'cancelled' ? html`<span class="stamp">Abgesagt</span>` : ''}</div>
        <h1>${ev.name}</h1>
        <p class="where">${c.name}, ${c.place}${c.country !== c.place ? `, ${c.country}` : ''}</p>
      </div>
      <p class="count">${over ? html`<b>Beendet</b>` : html`<span>Noch</span><b>${countdown(ev.start)}</b>`}</p>
    </header>
    <div class="sheet">
      <figure>${bigTrack(ev, true)}${trackCaption(ev)}</figure>
      <div class="facts">
        <dl class="fact-grid">
          <div><dt>Länge</dt><dd>${formatKm(l.lengthKm)}</dd></div>
          <div><dt>Kurven</dt><dd>${l.turns ?? 'folgt'}</dd></div>
          <div><dt>Format</dt><dd>${FORMAT[ev.format] ?? ev.format}</dd></div>
          <div><dt>Ortszeit</dt><dd>${utcOffset(c.timezone, ev.end)}</dd></div>
          <div class="wide"><dt>Wochenende</dt><dd>${formatLong(ev.start)} – ${formatLong(ev.end)}</dd></div>
          ${ev.pointsScale ? html`<div class="wide"><dt>Punkte für den Sieg</dt><dd>${model.series[ev.series].scoring[ev.pointsScale][0]}</dd></div>` : ''}
        </dl>
        ${ev.sameWeekend.length ? html`<div class="same"><h2 class="label">Am selben Wochenende</h2>${ev.sameWeekend.map((o) => model.byId[o]).map((o) => html`<a href="#/rennen/${o.id}">${tag(model, o.series)}<b>${o.name}</b><span>${formatRange(o.start, o.end)}</span></a>`)}</div>` : ''}
        ${notes.length ? html`<p class="notes">${notes.join(' · ')}</p>` : ''}
      </div>
    </div>
    <div class="columns">
      <section><h2>Zeitplan</h2>${schedule(ev)}</section>
      <section><h2>Ergebnis</h2>${res?.race ? resultTables(model, ev, res.race) : html`<p class="empty">Noch kein Ergebnis. Die Tabelle erscheint nach dem Rennen.</p>`}</section>
    </div>
  </article>`;
}
