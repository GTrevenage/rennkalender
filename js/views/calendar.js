// Startseite: nächstes Rennwochenende, Saisonband und Programm (alle Rennen).
import { html } from '../lib/dom.js';
import { countdown, formatRange, monthName, today } from '../lib/dates.js';
import { weekendSummary } from '../lib/weekend.js';
import { bigTrack, formatKm, miniTrack, roundel, seriesChips, seriesVars, tag } from './parts.js';

function hero(model, ev) {
  if (!ev) return html`<p class="empty">Die Saison ist beendet.</p>`;
  const info = model.series[ev.series], c = ev.circuitInfo, l = ev.layoutInfo ?? {};
  const summary = weekendSummary(ev) || ev.notes.join(' · ');
  return html`<a class="hero" href="#/rennen/${ev.id}" style="${seriesVars(info)}">
    <div class="hero-info druck">
      <div class="kicker">${roundel(ev.round)}<span>Nächstes Rennwochenende · ${info.name} · Runde ${ev.round}</span></div>
      <div><h1>${ev.name}</h1><p class="where">${c.name}, ${c.place}</p></div>
      <dl class="stats">
        <div><dt>Noch</dt><dd>${countdown(ev.start)}</dd></div>
        <div><dt>Termin</dt><dd>${formatRange(ev.start, ev.end)}</dd></div>
        <div><dt>Länge</dt><dd>${formatKm(l.lengthKm)}</dd></div>
        <div><dt>Kurven</dt><dd>${l.turns ?? 'folgt'}</dd></div>
      </dl>
      ${summary ? html`<p class="plan">${summary}</p>` : ''}
    </div>
    <div class="hero-track">${bigTrack(ev)}</div>
  </a>`;
}

function rowNotes(model, ev, active) {
  const out = [];
  if (ev.format === 'sprint' && ev.series === 'f1') out.push('Sprint');
  if (ev.status === 'tentative') out.push('Unter Vorbehalt');
  if (ev.status === 'cancelled') out.push('Abgesagt');
  const others = ev.sameWeekend.map((id) => model.byId[id]).filter((o) => active.includes(o.series));
  if (others.length) out.push(`zeitgleich mit ${[...new Set(others.map((o) => model.series[o.series].short))].join(' und ')}`);
  return out.map((t) => ` · ${t}`).join('');
}

export function calendarView(model, { active }) {
  const now = today();
  const list = model.events.filter((e) => active.includes(e.series));
  let month = '';
  const rows = list.map((ev) => {
    const m = monthName(ev.start);
    const head = m !== month ? ((month = m), html`<h3 class="month">${m}</h3>`) : '';
    return html`${head}<a class="row${ev.end < now ? ' past' : ''}" href="#/rennen/${ev.id}">
      ${roundel(ev.round)}
      <span class="date">${formatRange(ev.start, ev.end)}${tag(model, ev.series)}</span>
      <span class="ev"><b>${ev.name}</b><span>${ev.circuitInfo.name}, ${ev.circuitInfo.place}${rowNotes(model, ev, active)}</span></span>
      ${miniTrack(ev)}
    </a>`;
  });
  return html`${hero(model, list.find((e) => e.end >= now && e.status !== 'cancelled'))}
    <section>
      <div class="section-head"><h2>Die Saison</h2>${seriesChips(model, active)}</div>
      <svg id="timeline" class="timeline" role="group" aria-label="Saisonübersicht" style="--lanes:${active.length}"></svg>
    </section>
    <section>
      <div class="section-head"><h2>Programm</h2><button id="ics" type="button" class="button">Als Kalenderdatei (.ics)</button></div>
      <div class="programm">${rows}</div>
    </section>`;
}
