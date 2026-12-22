import { html } from '../lib/dom.js';
import { computeStandings } from '../lib/standings.js';
import { formatLong } from '../lib/dates.js';

export function standingsView(model, series, clsArg) {
  const { calendar, results, teams } = model.perSeries[series];
  const info = model.series[series];
  const classes = info.classes ?? null;
  const cls = classes ? (classes[clsArg] ? clsArg : Object.keys(classes)[0]) : null;
  const conf = cls ? classes[cls] : { standings: info.standings, teamLabel: series === 'f1' ? 'Konstrukteure' : 'Teams' };

  const st = computeStandings({ calendar, results, scoring: info.scoring, teams, cls, manufacturerCars: conf.manufacturerCars });
  const teamName = Object.fromEntries(teams.map((t) => [t.id, t.name]));

  const seriesTabs = Object.keys(model.perSeries).map((s) => html`<a class="seg${s === series ? ' on' : ''}" href="#/wertung/${s}">${model.series[s].name}</a>`);
  const classTabs = classes
    ? html`<nav class="segs sub">${Object.entries(classes).map(([k, c]) => html`<a class="seg${k === cls ? ' on' : ''}" href="#/wertung/${series}/${k}">${c.name}</a>`)}</nav>`
    : '';

  const table = (title, rows, withTeam) => html`<section><h2>${title}</h2>
    <div class="scroll"><table><thead><tr><th class="n">Pos.</th><th>Name</th>${withTeam ? html`<th>Team</th>` : ''}<th class="n">Siege</th><th class="n">Punkte</th></tr></thead>
    <tbody>${rows.map((r, i) => html`<tr><td class="n big">${st.racesCounted ? i + 1 : '–'}</td><td>${teamName[r.name] ?? r.name}</td>${withTeam ? html`<td>${teamName[r.team] ?? r.team ?? ''}</td>` : ''}<td class="n">${r.wins}</td><td class="n">${r.points}</td></tr>`)}</tbody></table></div></section>`;

  const note = conf.manufacturerCars
    ? html`<p class="mute small">Herstellerwertung: Pro Rennen zählen die ${conf.manufacturerCars} bestplatzierten Autos jedes Herstellers.</p>`
    : '';
  const first = calendar[0];
  const placeholder = cls && teams.some((t) => t.class === cls && t.placeholder);

  return html`<div class="section-head"><h1>Wertung</h1></div><nav class="segs">${seriesTabs}</nav>${classTabs}
    ${st.racesCounted === 0 ? html`<p class="empty">Noch keine Läufe gewertet. Saisonstart: ${first.name}, ${formatLong(first.end)}.</p>` : html`<p class="mute">${st.racesCounted} von ${calendar.length} Läufen gewertet.</p>`}
    ${conf.standings.includes('drivers') ? (st.drivers.length ? table('Fahrer', st.drivers, true) : html`<section><h2>Fahrer</h2><p class="empty">Erscheint nach dem ersten Ergebnis.</p></section>`) : ''}
    ${table(conf.teamLabel, st.teams, false)}
    ${placeholder ? html`<p class="mute small">Vorläufig nach Hersteller aufgelistet. Die Teams folgen mit der Nennliste 2027.</p>` : ''}
    ${note}`;
}
