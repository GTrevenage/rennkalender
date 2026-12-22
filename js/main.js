// Einstiegspunkt: Daten laden, Zustand halten, Hash-Router.
// Routen: #/kalender  #/rennen/<id>  #/teams  #/wertung/<serie>[/<klasse>]
import { loadSeason } from './lib/data.js';
import { render, html } from './lib/dom.js';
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

let calendarScroll = 0; // Scrollposition der Startseite, damit man nach einer Detailseite dort weiterliest
let lastPage = null;

function drawBand() {
  const svg = $('timeline');
  if (svg) drawTimeline(svg, model, state.active);
}

function route() {
  const [, page = 'kalender', arg, arg2] = location.hash.split('/');
  document.querySelectorAll('.tabs a').forEach((a) => a.setAttribute('aria-current', a.dataset.page === page || (page === 'rennen' && a.dataset.page === 'kalender') ? 'page' : 'false'));
  const view = $('view');
  if (page === 'rennen') render(view, detailView(model, arg));
  else if (page === 'teams') render(view, teamsView(model, state));
  else if (page === 'wertung') render(view, standingsView(model, model.perSeries[arg] ? arg : state.active[0], arg2));
  else render(view, calendarView(model, state));
  drawBand();
  if (page === 'rennen' || (lastPage && page !== lastPage)) {
    window.scrollTo(0, page === 'kalender' && lastPage === 'rennen' ? calendarScroll : 0);
  }
  lastPage = page;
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

  // Serienfilter: die Buttons werden bei jeder Änderung neu gezeichnet, darum hängt der Listener an #view
  $('view').addEventListener('click', (e) => {
    if (lastPage === 'kalender' && e.target.closest('a')) calendarScroll = window.scrollY;
    const s = e.target.closest('.chip')?.dataset.s;
    if (!s) return;
    const next = state.active.includes(s) ? state.active.filter((x) => x !== s) : [...state.active, s];
    if (!next.length) return;
    state.active = Object.keys(model.perSeries).filter((x) => next.includes(x));
    store.set('active', state.active);
    route();
    document.querySelector(`.chip[data-s="${s}"]`)?.focus();
  });
  $('view').addEventListener('click', (e) => {
    if (e.target.id !== 'ics') return;
    const blob = new Blob([toIcs(model.events.filter((ev) => state.active.includes(ev.series)), model.series)], { type: 'text/calendar' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `rennkalender-${model.year}.ics` });
    a.click();
    URL.revokeObjectURL(a.href);
  });
  new ResizeObserver(drawBand).observe($('view'));
  addEventListener('hashchange', route);
  route();
}

boot();
