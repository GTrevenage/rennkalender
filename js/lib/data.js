// Lädt alle JSON-Dateien einer Saison und baut daraus ein Modell.
// buildModel() ist rein (keine Netzwerkzugriffe) und damit testbar.
import { overlaps } from './dates.js';

const get = async (path) => {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
};

export async function loadSeason(year, base = 'data') {
  const [seasons, series, circuits, layouts] = await Promise.all([
    get(`${base}/seasons.json`), get(`${base}/series.json`), get(`${base}/circuits.json`),
    get(`${base}/layouts.json`).catch(() => ({})),
  ]);
  // Reihenfolge der Serien festlegen, bevor die Dateien parallel (und beliebig schnell) eintreffen
  const perSeries = Object.fromEntries(seasons.series.map((s) => [s, null]));
  await Promise.all(seasons.series.map(async (s) => {
    const dir = `${base}/${year}/${s}`;
    const [calendar, teams, results] = await Promise.all([
      get(`${dir}/calendar.json`), get(`${dir}/teams.json`), get(`${dir}/results.json`),
    ]);
    perSeries[s] = { calendar, teams, results };
  }));
  return buildModel({ year, series, circuits, perSeries, layouts });
}

export function buildModel({ year, series, circuits, perSeries, layouts = {} }) {
  const events = [];
  for (const [s, { calendar }] of Object.entries(perSeries)) {
    for (const ev of calendar) {
      const circuit = circuits[ev.circuit];
      if (!circuit) throw new Error(`Strecke "${ev.circuit}" fehlt in circuits.json (${ev.id})`);
      const shape = layouts[ev.circuit] ?? null;
      events.push({
        ...ev, series: s, circuitInfo: circuit, layoutInfo: circuit.layouts?.[ev.layout] ?? null,
        // Umriss der Strecke; borrowed = Umriss stammt von einer anderen Variante (z. B. Auto statt Motorrad)
        shape: shape && { ...shape, borrowed: shape.config !== ev.layout },
      });
    }
  }
  events.sort((a, b) => a.start.localeCompare(b.start) || a.series.localeCompare(b.series));
  for (const ev of events) {
    ev.sameWeekend = events.filter((o) => o.series !== ev.series && overlaps(ev, o)).map((o) => o.id);
  }
  const byId = Object.fromEntries(events.map((e) => [e.id, e]));
  return { year, series, circuits, perSeries, layouts, events, byId };
}
