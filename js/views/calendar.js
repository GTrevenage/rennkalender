import { html } from '../lib/dom.js';
import { formatRange, monthName } from '../lib/dates.js';

export function tag(model, s) {
  return html`<span class="tag" style="--c:${model.series[s].color}">${model.series[s].short}</span>`;
}

function flags(model, ev, active) {
  const out = [];
  if (ev.format === 'sprint') out.push(html`<span class="pill">Sprint</span>`);
  if (ev.status === 'tentative') out.push(html`<span class="pill warn">Unter Vorbehalt</span>`);
  const others = ev.sameWeekend.map((id) => model.byId[id]).filter((o) => active.includes(o.series));
  if (others.length) out.push(html`<span class="pill">+ ${[...new Set(others.map((o) => model.series[o.series].short))].join(', ')}</span>`);
  return out;
}

export function calendarView(model, { active }) {
  const list = model.events.filter((e) => active.includes(e.series));
  let month = '';
  const rows = list.map((ev) => {
    const m = monthName(ev.start);
    const head = m !== month ? ((month = m), html`<h3 class="month">${m}</h3>`) : '';
    return html`${head}<a class="row" href="#/rennen/${ev.id}">
      <span class="date">${formatRange(ev.start, ev.end)}<small>Runde ${ev.round}</small></span>
      ${tag(model, ev.series)}
      <span class="ev"><b>${ev.name}</b><span>${ev.circuitInfo.name} · ${ev.circuitInfo.place}</span></span>
      <span class="flags">${flags(model, ev, active)}</span>
    </a>`;
  });
  return html`<div class="toolbar"><button id="ics" type="button">Als Kalenderdatei (.ics) exportieren</button></div>${rows}`;
}
