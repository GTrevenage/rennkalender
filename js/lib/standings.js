// Berechnet Fahrer- und Team-/Herstellerwertung aus results.json.
//
// Format von results.json:
// { "<eventId>": { "race": [ { "pos": 1, "driver": "Name", "team": "team-id", "points": 25? } ], "sprint": [...] } }
// - "points" ist optional; fehlt es, gilt das Punkteschema aus series.json.
// - "classified": false gibt 0 Punkte (z. B. Ausfall), sofern keine Punkte angegeben sind.
// - "drivers": [...] statt "driver": eine Fahrercrew teilt sich die Punkte (WEC).
// - "class": "hypercar" ordnet einen Eintrag einer Klasse zu (WEC). Ohne Angabe gilt die Klasse des Teams.
// - Im Kalender wählt "pointsScale" (z. B. "race24h") die Punkttabelle für das Hauptrennen.

export function pointsFor(entry, session, scoring, scale) {
  if (typeof entry.points === 'number') return entry.points;
  if (entry.classified === false) return 0;
  const table = (session === 'race' && scale ? scoring[scale] : scoring[session]) ?? [];
  return table[entry.pos - 1] ?? 0;
}

/**
 * @param calendar         Kalender der Serie
 * @param results          results.json der Serie
 * @param scoring          Punkteschema aus series.json
 * @param teams            teams.json der Serie
 * @param cls              optional: nur diese Klasse werten (WEC)
 * @param manufacturerCars optional: pro Team/Hersteller zählen nur die N besten Autos je Session
 */
export function computeStandings({ calendar, results, scoring, teams, cls = null, manufacturerCars = null }) {
  const teamClass = Object.fromEntries(teams.map((t) => [t.id, t.class ?? null]));
  const inClass = (e) => !cls || (e.class ?? teamClass[e.team]) === cls;
  const drivers = new Map();
  const teamRows = new Map(teams.filter((t) => !cls || t.class === cls).map((t) => [t.id, row(t.id, t.name)]));
  let racesCounted = 0;

  for (const ev of calendar) {
    const res = results[ev.id];
    if (!res) continue;
    const entriesOfEvent = Object.values(res).flat().filter(inClass);
    if (!entriesOfEvent.length) continue;
    racesCounted++;
    for (const [session, all] of Object.entries(res)) {
      const entries = all.filter(inClass);
      const scored = entries.map((e) => ({ e, pts: pointsFor(e, session, scoring, ev.pointsScale) }));

      for (const { e, pts } of scored) {
        for (const name of e.drivers ?? (e.driver ? [e.driver] : [])) add(drivers, name, e, pts, session, e.team);
      }

      // Teamwertung: alle Autos (F1, MotoGP) oder nur die besten N je Team (WEC-Hersteller)
      const byTeam = new Map();
      for (const s of scored) if (s.e.team) (byTeam.get(s.e.team) ?? byTeam.set(s.e.team, []).get(s.e.team)).push(s);
      for (const [team, list] of byTeam) {
        const counted = manufacturerCars ? [...list].sort((a, b) => b.pts - a.pts).slice(0, manufacturerCars) : list;
        const best = list.reduce((a, b) => (a.e.pos < b.e.pos ? a : b));
        const r = teamRows.get(team) ?? teamRows.set(team, row(team, team)).get(team);
        r.points += counted.reduce((sum, s) => sum + s.pts, 0);
        if (session === 'race' && best.e.classified !== false) {
          if (best.e.pos === 1) r.wins++;
          r.finishes.push(best.e.pos);
        }
      }
    }
  }
  return { racesCounted, drivers: sort([...drivers.values()]), teams: sort([...teamRows.values()]) };
}

function row(id, name) { return { id, name, points: 0, wins: 0, finishes: [] }; }

function add(map, id, entry, pts, session, team) {
  if (!map.has(id)) map.set(id, row(id, id));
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
