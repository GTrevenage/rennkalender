// Lokale Eingabeseite für Ergebnisse (MotoGP, WEC). Speichern geht nur über npm run dev,
// auf der veröffentlichten Website erscheint stattdessen ein Hinweis.
import { loadSeason } from './lib/data.js';
import { html, render } from './lib/dom.js';
import { formatRange, today } from './lib/dates.js';
import { buildEntries, checkEntries, toRows } from './lib/results.js';

const SESSIONS = { race: 'Rennen', sprint: 'Sprint', hyperpole: 'Hyperpole' };
const app = document.getElementById('app');
const empty = () => ({ name: '', team: '', car: '', dnf: false });

let model, year;
const sel = { series: null, event: null, session: 'race', cls: null };
let rows = [], dirty = false, dragged = null;

const info = () => model.series[sel.series];
const store = () => model.perSeries[sel.series];
const isCrew = () => Boolean(info().classes);
const teams = () => store().teams.filter((t) => !isCrew() || t.class === sel.cls);
const teamIds = () => teams().map((t) => t.id);
// Zusätzliche Punktetabellen wie race8h sind keine eigenen Sessions
const sessions = () => Object.keys(info().scoring).filter((s) => SESSIONS[s]);
const saved = (eventId, session) => (store().results[eventId]?.[session] ?? []).filter((e) => teamIds().includes(e.team));

// Fahrerfeld aus dem letzten eingetragenen Ergebnis dieser Klasse, sonst aus teams.json
function knownField() {
  const own = saved(sel.event, 'race').length ? [sel.event] : [];
  const ids = [...own, ...store().calendar.map((e) => e.id).reverse()];
  for (const id of ids) for (const s of sessions()) {
    if (s === 'hyperpole' || (id === sel.event && s === sel.session)) continue;
    const list = saved(id, s);
    if (list.length) return toRows(list).map((r) => ({ ...r, dnf: false }));
  }
  return teams().flatMap((t) => (isCrew()
    ? (t.drivers.length ? [{ ...empty(), name: t.drivers.join(', '), team: t.id }] : [])
    : t.drivers.map((d) => ({ ...empty(), name: d, team: t.id }))));
}

function defaultEvent() {
  const cal = store().calendar, now = today();
  return (cal.find((e) => e.end <= now && !saved(e.id, 'race').length) ?? cal.findLast((e) => e.end <= now) ?? cal[0]).id;
}

function loadRows() {
  const list = saved(sel.event, sel.session);
  rows = list.length ? toRows(list) : [empty()];
  dirty = false;
}

function rowView(r, i) {
  return html`<li class="entry${isCrew() ? ' crew' : ''}" data-i="${i}">
    <span class="pos" draggable="true" title="Zum Verschieben ziehen">${r.dnf ? '–' : rows.slice(0, i + 1).filter((x) => !x.dnf).length}</span>
    ${isCrew() ? html`<input data-f="car" value="${r.car}" placeholder="#8" aria-label="Startnummer">` : ''}
    <input data-f="name" value="${r.name}" list="${isCrew() ? '' : 'names'}" autocomplete="off" placeholder="${isCrew() ? 'Fahrer, mit Komma getrennt' : 'Fahrer'}" aria-label="Fahrer">
    <select data-f="team" aria-label="Team"><option value="">Team wählen</option>${teams().map((t) => (t.id === r.team
      ? html`<option value="${t.id}" selected>${t.name}</option>` : html`<option value="${t.id}">${t.name}</option>`))}</select>
    <label class="dnf">${r.dnf ? html`<input type="checkbox" data-f="dnf" checked>` : html`<input type="checkbox" data-f="dnf">`}Ausfall</label>
    <span class="tools">
      <button type="button" data-a="up" aria-label="Nach oben">↑</button><button type="button" data-a="down" aria-label="Nach unten">↓</button><button type="button" data-a="del" aria-label="Zeile löschen">×</button>
    </span></li>`;
}

const option = (value, label, current) => (value === current ? html`<option value="${value}" selected>${label}</option>` : html`<option value="${value}">${label}</option>`);

function draw() {
  const manual = Object.keys(model.perSeries).filter((s) => model.series[s].source === 'manual');
  render(app, html`
    <div class="fields">
      <label>Serie<select data-s="series">${manual.map((s) => option(s, model.series[s].name, sel.series))}</select></label>
      <label class="race">Rennen<select data-s="event">${store().calendar.map((e) => option(e.id, `${e.round}. ${e.name}, ${formatRange(e.start, e.end)}${saved(e.id, 'race').length ? ' (eingetragen)' : ''}`, sel.event))}</select></label>
      <label>Session<select data-s="session">${sessions().map((s) => option(s, SESSIONS[s], sel.session))}</select></label>
      ${isCrew() ? html`<label>Klasse<select data-s="cls">${Object.entries(info().classes).map(([k, c]) => option(k, c.name, sel.cls))}</select></label>` : ''}
    </div>
    ${sel.session === 'hyperpole' ? html`<p class="mute">Hier reicht das Auto auf Platz 1, nur dafür gibt es einen Punkt.</p>` : ''}
    <ol class="list">${rows.map(rowView)}</ol>
    <div class="actions">
      <button type="button" class="button" data-a="add">Zeile hinzufügen</button>
      <button type="button" class="button" data-a="field">Fahrerfeld übernehmen</button>
      <button type="button" class="button save" data-a="save">Speichern</button>
    </div>
    <p id="msg" role="status"></p>`);
  const names = new Map(Object.values(store().results).flatMap((r) => Object.values(r).flat()).filter((e) => e.driver).map((e) => [e.driver, e.team]));
  for (const t of store().teams) for (const d of t.drivers) names.set(d, t.id);
  draw.teamOf = names;
  render(document.getElementById('names'), html`${[...names.keys()].sort().map((n) => html`<option value="${n}"></option>`)}`);
}

function message(text, bad = false) {
  const el = document.getElementById('msg');
  el.textContent = text;
  el.className = bad ? 'bad' : '';
}

const move = (from, to) => { if (to >= 0 && to < rows.length) { rows.splice(to, 0, ...rows.splice(from, 1)); dirty = true; draw(); } };

async function save() {
  const entries = buildEntries(rows, { crew: isCrew() });
  const errors = checkEntries(entries, teamIds());
  if (errors.length) return message(errors.join('\n'), true);
  if (!entries.length && saved(sel.event, sel.session).length && !confirm('Die Liste ist leer. Gespeichertes Ergebnis dieser Session löschen?')) return;
  try {
    const res = await fetch('api/result', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ series: sel.series, eventId: sel.event, session: sel.session, cls: sel.cls, entries }),
    });
    const body = await res.json();
    if (!res.ok) return message(body.errors.join('\n'), true);
  } catch {
    return message('Speichern fehlgeschlagen. Läuft npm run dev noch? Deine Eingaben sind noch da.', true);
  }
  model = await loadSeason(year);
  loadRows();
  draw();
  message(entries.length ? `Gespeichert: ${entries.length} Einträge. Zum Veröffentlichen noch mit Git hochladen.` : 'Gespeichert: kein Ergebnis für diese Session.');
}

app.addEventListener('input', (e) => {
  const li = e.target.closest('.entry'), f = e.target.dataset.f;
  if (!li || !f) return;
  const r = rows[li.dataset.i];
  r[f] = f === 'dnf' ? e.target.checked : e.target.value;
  dirty = true;
  if (f === 'dnf') return draw();
  // Bekannter Fahrer: Team gleich mit ausfüllen
  if (f === 'name' && !r.team && draw.teamOf.has(r.name)) {
    r.team = draw.teamOf.get(r.name);
    li.querySelector('[data-f="team"]').value = r.team;
  }
});
app.addEventListener('change', (e) => {
  const key = e.target.dataset.s;
  if (!key) return;
  if (dirty && !confirm('Nicht gespeicherte Eingaben verwerfen?')) return draw();
  sel[key] = e.target.value;
  if (key === 'series') {
    sel.cls = isCrew() ? Object.keys(info().classes)[0] : null;
    sel.session = 'race';
    sel.event = defaultEvent();
  }
  loadRows();
  draw();
  app.querySelector(`[data-s="${key}"]`).focus();
});
app.addEventListener('click', (e) => {
  const a = e.target.dataset.a, i = Number(e.target.closest('.entry')?.dataset.i);
  if (a === 'up') move(i, i - 1);
  if (a === 'down') move(i, i + 1);
  if (a === 'del') { rows.splice(i, 1); dirty = true; draw(); }
  if (a === 'add') { rows.push(empty()); draw(); app.querySelector('.entry:last-child [data-f]').focus(); }
  if (a === 'field') {
    const field = knownField();
    if (!field.length) return message('Noch kein Fahrerfeld bekannt. Nach dem ersten eingetragenen Rennen steht es hier zur Verfügung.');
    if (rows.some((r) => r.name) && !confirm('Aktuelle Liste ersetzen?')) return;
    rows = field; dirty = true; draw();
  }
  if (a === 'save') save();
});
// Enter im letzten Feld legt eine neue Zeile an
app.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.dataset.f !== 'name' || !e.target.value) return;
  const i = Number(e.target.closest('.entry').dataset.i);
  if (i === rows.length - 1) rows.push(empty());
  draw();
  app.querySelector(`.entry[data-i="${i + 1}"] [data-f]`).focus();
});
app.addEventListener('dragstart', (e) => { dragged = Number(e.target.closest('.entry')?.dataset.i); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); });
app.addEventListener('dragover', (e) => {
  const li = e.target.closest('.entry');
  if (!li || dragged === null) return;
  e.preventDefault();
  app.querySelectorAll('.over').forEach((x) => x.classList.remove('over'));
  li.classList.add('over');
});
app.addEventListener('drop', (e) => { const li = e.target.closest('.entry'); if (li && dragged !== null) { e.preventDefault(); move(dragged, Number(li.dataset.i)); } });
app.addEventListener('dragend', () => { dragged = null; app.querySelectorAll('.over').forEach((x) => x.classList.remove('over')); });
addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

async function boot() {
  const local = await fetch('api/status').then((r) => r.ok, () => false);
  if (!local) {
    render(app, html`<p class="empty">Ergebnisse lassen sich nur auf dem eigenen Rechner eintragen: Projekt mit „npm run dev“ starten und dort diese Seite öffnen.</p>`);
    return;
  }
  year = (await (await fetch('data/seasons.json')).json()).current;
  model = await loadSeason(year);
  sel.series = Object.keys(model.perSeries).find((s) => model.series[s].source === 'manual');
  sel.cls = isCrew() ? Object.keys(info().classes)[0] : null;
  sel.event = defaultEvent();
  loadRows();
  draw();
}
boot();
