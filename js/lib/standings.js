// Berechnet Fahrer- und Teamwertung aus results.json.
//
// Format von results.json:
// { "<eventId>": { "race": [ { "pos": 1, "driver": "Name", "team": "team-id", "points": 25? } ], "sprint": [...] } }
// - "points" ist optional; fehlt es, wird das Punkteschema aus series.json genutzt.
// - "classified": false gibt 0 Punkte (z. B. Ausfall), sofern keine Punkte angegeben sind.
// - pointsMultiplier im Kalender (z. B. Le Mans = 2) gilt nur für das Hauptrennen.

export function pointsFor(entry, session, scoring, multiplier = 1) {
  if (typeof entry.points === 'number') return entry.points;
  if (entry.classified === false) return 0;
  const table = scoring[session] ?? [];
  const base = table[entry.pos - 1] ?? 0;
  return session === 'race' ? base * multiplier : base;
}

export function computeStandings({ calendar, results, scoring, teams }) {
  const drivers = new Map();
  const teamRows = new Map(teams.map((t) => [t.id, row(t.id, t.name)]));
  const multiplier = Object.fromEntries(calendar.map((e) => [e.id, e.pointsMultiplier ?? 1]));
  let racesCounted = 0;

  for (const ev of calendar) {
    const res = results[ev.id];
    if (!res) continue;
    racesCounted++;
    for (const [session, entries] of Object.entries(res)) {
      for (const e of entries) {
        const pts = pointsFor(e, session, scoring, multiplier[ev.id]);
        if (e.driver) add(drivers, e.driver, e.driver, e, pts, session, e.team);
        if (e.team) add(teamRows, e.team, e.team, e, pts, session);
      }
    }
  }
  return { racesCounted, drivers: sort([...drivers.values()]), teams: sort([...teamRows.values()]) };
}

function row(id, name) { return { id, name, points: 0, wins: 0, finishes: [] }; }

function add(map, id, name, entry, pts, session, team) {
  if (!map.has(id)) map.set(id, row(id, name));
  const r = map.get(id);
  r.points += pts;
  if (team) r.team = team;
  if (session === 'race' && entry.classified !== false) {
    if (entry.pos === 1) r.wins++;
    r.finishes.push(entry.pos);
  }
}

// Punkte, dann Siege, dann Countback (mehr 2. Plätze, 3. Plätze, …).
export function sort(rows) {
  return rows.sort((a, b) => b.points - a.points || b.wins - a.wins || countback(a, b) || a.name.localeCompare(b.name));
}

function countback(a, b) {
  const max = Math.max(0, ...a.finishes, ...b.finishes);
  for (let p = 2; p <= max; p++) {
    const d = b.finishes.filter((x) => x === p).length - a.finishes.filter((x) => x === p).length;
    if (d) return d;
  }
  return 0;
}
