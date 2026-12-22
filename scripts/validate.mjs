// Prüft alle Daten auf Konsistenz: npm run validate
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../data/', import.meta.url));
const load = async (p) => JSON.parse(await readFile(root + p, 'utf8'));
const errors = [], warnings = [];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const seasons = await load('seasons.json');
const series = await load('series.json');
const circuits = await load('circuits.json');
const layouts = await load('layouts.json').catch(() => ({}));
for (const id of Object.keys(layouts)) if (!circuits[id]) errors.push(`layouts.json: unbekannte Strecke ${id}`);

for (const [id, c] of Object.entries(circuits)) {
  if (!c.timezone) errors.push(`Strecke ${id}: timezone fehlt`);
  else { try { new Intl.DateTimeFormat('de', { timeZone: c.timezone }); } catch { errors.push(`Strecke ${id}: ungültige Zeitzone ${c.timezone}`); } }
  if (!layouts[id]) warnings.push(`Strecke ${id}: Layout fehlt`);
  for (const [cfg, l] of Object.entries(c.layouts ?? {})) {
    if (l.lengthKm == null) warnings.push(`Strecke ${id}/${cfg}: Länge fehlt`);
  }
}

for (const year of seasons.seasons) {
  const ids = new Set();
  for (const s of seasons.series) {
    if (!series[s]) { errors.push(`Serie ${s} fehlt in series.json`); continue; }
    const cal = await load(`${year}/${s}/calendar.json`);
    const teams = await load(`${year}/${s}/teams.json`);
    const results = await load(`${year}/${s}/results.json`);
    const teamIds = new Set(teams.map((t) => t.id));
    const classes = series[s].classes;
    for (const t of teams) {
      if (classes && !classes[t.class]) errors.push(`${year}/${s}/teams.json: Team ${t.id} hat keine gültige Klasse (${Object.keys(classes).join(', ')})`);
    }
    const evIds = new Set();
    cal.forEach((ev, i) => {
      const where = `${year}/${s} #${i + 1} (${ev.id})`;
      if (ids.has(ev.id)) errors.push(`${where}: doppelte ID`);
      ids.add(ev.id); evIds.add(ev.id);
      if (ev.round !== i + 1) errors.push(`${where}: Runde ${ev.round} statt ${i + 1}`);
      if (!ISO.test(ev.start) || !ISO.test(ev.end)) errors.push(`${where}: Datum nicht im Format JJJJ-MM-TT`);
      for (const n of ev.notes ?? []) if (/^__.*__$/.test(n)) errors.push(`${where}: Platzhalter ${n} im Hinweistext`);
      if (ev.end < ev.start) errors.push(`${where}: Ende vor Start`);
      if (i && ev.start < cal[i - 1].start) errors.push(`${where}: Reihenfolge stimmt nicht`);
      const c = circuits[ev.circuit];
      if (!c) errors.push(`${where}: unbekannte Strecke ${ev.circuit}`);
      else if (!c.layouts?.[ev.layout]) errors.push(`${where}: Layout ${ev.layout} fehlt bei ${ev.circuit}`);
      if (ev.pointsScale && !series[s].scoring[ev.pointsScale]) errors.push(`${where}: Punkttabelle "${ev.pointsScale}" fehlt in series.json`);
      for (const ss of ev.sessions ?? []) {
        if (Number.isNaN(Date.parse(ss.start)) || !/(Z|[+-]\d{2}:\d{2})$/.test(ss.start)) errors.push(`${where}: Session "${ss.name}" braucht ISO-Zeit mit Zeitzone`);
      }
    });
    for (const [evId, res] of Object.entries(results)) {
      if (!evIds.has(evId)) errors.push(`${year}/${s}/results.json: unbekanntes Rennen ${evId}`);
      for (const [session, entries] of Object.entries(res)) {
        if (!series[s].scoring[session]) errors.push(`${evId}: kein Punkteschema für "${session}"`);
        for (const e of entries) {
          if (e.team && !teamIds.has(e.team)) errors.push(`${evId}/${session}: unbekanntes Team ${e.team}`);
          if (e.class && classes && !classes[e.class]) errors.push(`${evId}/${session}: unbekannte Klasse ${e.class}`);
          if (!Number.isInteger(e.pos) || e.pos < 1) errors.push(`${evId}/${session}: ungültige Position ${e.pos}`);
        }
      }
    }
  }
}

for (const w of warnings) console.warn('Hinweis:', w);
for (const e of errors) console.error('Fehler:', e);
console.log(`${errors.length} Fehler, ${warnings.length} Hinweise.`);
process.exit(errors.length ? 1 : 0);
