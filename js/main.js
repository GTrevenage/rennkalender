// Einstiegspunkt: Daten laden, Zustand halten, Hash-Router.
// Routen: #/kalender  #/rennen/<id>  #/teams  #/wertung/<serie>[/<klasse>]
import { loadSeason } from './lib/data.js';
import { render, html } from './lib/dom.js';
import { daysUntil, formatRange } from './lib/dates.js';
import { toIcs } from './lib/ics.js';
import { calendarView } from './views/calendar.js';
import { detailView } from './views/detail.js';
import { teamsView } from './views/teams.js';
import { standingsView } from './views/standings.js';
import { drawTimeline } from './views/timeline.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* egal */ } },
};

let model;
const state = { active: [] };

function renderChips() {
  render($('chips'), html`${Object.keys(model.perSeries).map((s) => html`<button type="button" class="chip" data-s="${s}" aria-pressed="${state.active.includes(s)}" style="--c:${model.series[s].color}"><i></i>${model.series[s].name}</button>`)}`);
}

function renderNext() {
  const now = new Date().toISOString().slice(0, 10);
  const n = model.events.find((e) => state.active.includes(e.series) && e.end >= now);
  render($('next'), n
    ? html`<span class="mute">Nächstes Wochenende · ${model.series[n.series].short}</span><b>${daysUntil(n.start) === 0 ? 'Jetzt' : `in ${daysUntil(n.start)} Tagen`}</b><a href="#/rennen/${n.id}">${n.name}, ${formatRange(n.start, n.end)}</a>`
    : html`<span class="mute">Saison beendet</span>`);
}

function route() {
  const [, page = 'kalender', arg, arg2] = location.hash.split('/');
  document.querySelectorAll('.tabs a').forEach((a) => a.setAttribute('aria-current', a.dataset.page === page || (page === 'rennen' && a.dataset.page === 'kalender') ? 'page' : 'false'));
  const view = $('view');
  if (page === 'rennen') render(view, detailView(model, arg));
  else if (page === 'teams') render(view, teamsView(model, state));
  else if (page === 'wertung') render(view, standingsView(model, model.perSeries[arg] ? arg : state.active[0], arg2));
  else render(view, calendarView(model, state));
  if (page === 'rennen') window.scrollTo(0, 0);
}

function refresh() {
  renderChips();
  renderNext();
  drawTimeline($('timeline'), model, state.active);
  route();
}

async function boot() {
  try {
    const { current } = await (await fetch('data/seasons.json')).json();
    model = await loadSeason(current);
  } catch (err) {
    render($('view'), html`<p class="empty">Daten konnten nicht geladen werden: ${err.message}<br>Tipp: Die Seite muss über einen lokalen Server laufen (siehe README).</p>`);
    throw err;
  }
  document.title = `Rennkalender ${model.year}`;
  $('year').textContent = model.year;
  state.active = store.get('active', Object.keys(model.perSeries)).filter((s) => model.perSeries[s]);
  if (!state.active.length) state.active = Object.keys(model.perSeries);

  $('chips').addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    const s = b.dataset.s;
    const next = state.active.includes(s) ? state.active.filter((x) => x !== s) : [...state.active, s];
    if (!next.length) return;
    state.active = Object.keys(model.perSeries).filter((x) => next.includes(x));
    store.set('active', state.active);
    refresh();
  });
  $('view').addEventListener('click', (e) => {
    if (e.target.id !== 'ics') return;
    const blob = new Blob([toIcs(model.events.filter((ev) => state.active.includes(ev.series)), model.series)], { type: 'text/calendar' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `rennkalender-${model.year}.ics` });
    a.click();
    URL.revokeObjectURL(a.href);
  });
  new ResizeObserver(() => drawTimeline($('timeline'), model, state.active)).observe($('timeline'));
  addEventListener('hashchange', route);
  refresh();
}

boot();
