// Holt F1-Session-Zeiten und Ergebnisse von der Jolpica-API (Ergast-kompatibel)
// und schreibt sie in data/<jahr>/f1/. Aufruf: npm run fetch:f1 [-- 2027]
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const API = 'https://api.jolpi.ca/ergast/f1';

// Manche Server lehnen Anfragen ohne aussagekräftigen User-Agent ab (Node schickt nur "node").
// Daher weist sich das Skript als dieses Projekt aus.
const HEADERS = {
  'User-Agent': 'Rennkalender/0.1 (privates Fanprojekt; Node.js)',
  Accept: 'application/json',
};

// Jolpica-constructorId → unsere Team-ID (Rest: Unterstrich → Bindestrich)
const TEAM_MAP = { red_bull: 'red-bull', aston_martin: 'aston-martin', rb: 'racing-bulls', sauber: 'audi' };
export const teamId = (constructorId) => TEAM_MAP[constructorId] ?? constructorId.replace(/_/g, '-');

const SESSION_KEYS = [
  ['FirstPractice', '1. Training'], ['SecondPractice', '2. Training'], ['ThirdPractice', '3. Training'],
  ['SprintQualifying', 'Sprint-Qualifying'], ['Sprint', 'Sprint'], ['Qualifying', 'Qualifying'],
];

export function sessionsFromRace(race) {
  const out = [];
  for (const [key, name] of SESSION_KEYS) {
    const s = race[key];
    if (s?.date && s?.time) out.push({ name, start: `${s.date}T${s.time}` });
  }
  if (race.date && race.time) out.push({ name: 'Rennen', start: `${race.date}T${race.time}` });
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

export function entriesFrom(list) {
  return list.map((r) => ({
    pos: Number(r.position),
    driver: `${r.Driver.givenName} ${r.Driver.familyName}`,
    team: teamId(r.Constructor.constructorId),
    points: Number(r.points),
    classified: /^\d+$/.test(r.positionText),
  }));
}

async function getAll(path) {
  const races = [];
  for (let offset = 0; ; offset += 100) {
    const url = `${API}/${path}?limit=100&offset=${offset}`;
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) {
      const body = (await res.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
      throw new Error(`${url}\nHTTP ${res.status} ${res.statusText}${body ? `\nAntwort des Servers: ${body}` : ''}`);
    }
    const { MRData } = await res.json();
    for (const r of MRData.RaceTable.Races) {
      const prev = races.find((x) => x.round === r.round);
      if (prev) { for (const k of ['Results', 'SprintResults']) if (r[k]) prev[k] = [...(prev[k] ?? []), ...r[k]]; }
      else races.push(r);
    }
    if (offset + 100 >= Number(MRData.total)) return races;
    await new Promise((ok) => setTimeout(ok, 300)); // freundlich zum Rate-Limit
  }
}

async function main() {
  const year = process.argv[2] ?? JSON.parse(await readFile(new URL('../data/seasons.json', import.meta.url))).current;
  const dir = fileURLToPath(new URL(`../data/${year}/f1/`, import.meta.url));
  const calendar = JSON.parse(await readFile(dir + 'calendar.json', 'utf8'));
  const byRound = Object.fromEntries(calendar.map((e) => [String(e.round), e]));

  const schedule = await getAll(`${year}/races.json`);
  if (!schedule.length) {
    console.log(`Jolpica hat für ${year} noch keine Termine. Das ist vor Saisonbeginn normal; nichts geändert.`);
    return;
  }
  for (const race of schedule) {
    const ev = byRound[race.round];
    if (!ev) { console.warn(`Runde ${race.round} (${race.raceName}) fehlt im Kalender`); continue; }
    if (ev.end !== race.date) console.warn(`Runde ${race.round}: Renntag laut API ${race.date}, im Kalender ${ev.end}`);
    const sessions = sessionsFromRace(race);
    if (sessions.length) ev.sessions = sessions;
  }

  const results = {};
  for (const race of await getAll(`${year}/results.json`)) {
    const ev = byRound[race.round];
    if (ev && race.Results?.length) (results[ev.id] ??= {}).race = entriesFrom(race.Results);
  }
  for (const race of await getAll(`${year}/sprint.json`)) {
    const ev = byRound[race.round];
    if (ev && race.SprintResults?.length) (results[ev.id] ??= {}).sprint = entriesFrom(race.SprintResults);
  }

  await writeFile(dir + 'calendar.json', JSON.stringify(calendar, null, 2) + '\n');
  await writeFile(dir + 'results.json', JSON.stringify(results, null, 2) + '\n');
  console.log(`F1 ${year}: ${schedule.length} Termine, ${Object.keys(results).length} Rennen mit Ergebnis.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => {
  console.error('F1-Import fehlgeschlagen:\n' + e.message);
  console.error('\nTipp: Öffne die URL oben im Browser. Klappt es dort, liegt es an der Anfrage des Skripts; '
    + 'kommt auch dort ein Fehler, ist die API gerade nicht erreichbar oder sperrt dein Netz.');
  process.exit(1);
});
