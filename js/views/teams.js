import { html } from '../lib/dom.js';

const sub = (t) => [t.powerUnit, t.manufacturer, t.class && `${t.class} · ${t.rules}`, t.debut && `neu ${t.debut}`].filter(Boolean).join(' · ');

export function teamsView(model, { active }) {
  return active.map((s) => html`<section class="sec">
    <h2><i style="background:${model.series[s].color}"></i>${model.series[s].name}</h2>
    <div class="grid">${model.perSeries[s].teams.map((t) => html`<div class="card"><b>${t.name}</b><span>${sub(t)}</span>
      ${t.drivers.length ? html`<ul>${t.drivers.map((d) => html`<li>${d}</li>`)}</ul>` : html`<span class="mute small">Fahrer folgen</span>`}</div>`)}</div>
  </section>`);
}
