import { html } from '../lib/dom.js';

const sub = (t) => [t.powerUnit, t.manufacturer && t.manufacturer !== t.name && t.manufacturer, t.rules, t.debut && `neu ${t.debut}`].filter(Boolean).join(' · ');

const card = (t) => html`<div class="card"><b>${t.name}</b><span>${sub(t)}</span>
  ${t.drivers.length ? html`<ul>${t.drivers.map((d) => html`<li>${d}</li>`)}</ul>` : html`<span class="mute small">Fahrer folgen</span>`}</div>`;

function grid(teams) { return html`<div class="grid">${teams.map(card)}</div>`; }

export function teamsView(model, { active }) {
  return active.map((s) => {
    const info = model.series[s], teams = model.perSeries[s].teams;
    const body = info.classes
      ? Object.entries(info.classes).map(([k, c]) => {
        const list = teams.filter((t) => t.class === k);
        return html`<h3>${c.name}</h3>${grid(list)}${list.some((t) => t.placeholder) ? html`<p class="mute small">Vorläufig nach Hersteller (Stand 2026). Die Teams folgen mit der Nennliste 2027.</p>` : ''}`;
      })
      : grid(teams);
    return html`<section class="sec"><h2><i style="background:${info.color}"></i>${info.name}</h2>${body}</section>`;
  });
}
