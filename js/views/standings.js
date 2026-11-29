import { html } from '../lib/dom.js';
import { computeStandings } from '../lib/standings.js';
import { formatLong } from '../lib/dates.js';

export function standingsView(model, series) {
  const { calendar, results, teams } = model.perSeries[series];
  const info = model.series[series];
  const st = computeStandings({ calendar, results, scoring: info.scoring, teams });
  const teamName = Object.fromEntries(teams.map((t) => [t.id, t.name]));
  const tabs = Object.keys(model.perSeries).map((s) => html`<a class="seg${s === series ? ' on' : ''}" href="#/wertung/${s}">${model.series[s].name}</a>`);

  const table = (title, rows, withTeam) => html`<h3>${title}</h3>
    <table><thead><tr><th class="n">Pos.</th><th>Name</th>${withTeam ? html`<th>Team</th>` : ''}<th class="n">Siege</th><th class="n">Punkte</th></tr></thead>
    <tbody>${rows.map((r, i) => html`<tr><td class="n">${i + 1}</td><td>${teamName[r.name] ?? r.name}</td>${withTeam ? html`<td>${teamName[r.team] ?? r.team ?? ''}</td>` : ''}<td class="n">${r.wins}</td><td class="n">${r.points}</td></tr>`)}</tbody></table>`;

  const first = calendar[0];
  return html`<nav class="segs">${tabs}</nav>
    ${st.racesCounted === 0 ? html`<p class="empty">Noch keine Läufe gewertet. Saisonstart: ${first.name}, ${formatLong(first.end)}.</p>` : html`<p class="mute">${st.racesCounted} von ${calendar.length} Läufen gewertet.</p>`}
    ${info.standings.includes('drivers') ? (st.drivers.length ? table('Fahrer', st.drivers, true) : html`<h3>Fahrer</h3><p class="mute">Erscheint nach dem ersten Ergebnis.</p>`) : ''}
    ${table(series === 'f1' ? 'Konstrukteure' : series === 'wec' ? 'Hersteller (Hypercar)' : 'Teams', st.teams, false)}`;
}
