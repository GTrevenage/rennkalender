// Ergebnisse zusammenbauen und prüfen. Ohne DOM und Netzwerk, wird von der Eingabeseite,
// vom lokalen Server (scripts/serve.mjs) und den Tests benutzt.

// Zeilen des Formulars → Einträge für results.json. Die Position ergibt sich aus der Reihenfolge;
// Ausfälle rutschen ans Ende, damit die Platzierungen der gewerteten Fahrer lückenlos bleiben.
export function buildEntries(rows, { crew = false } = {}) {
  const filled = rows.filter((r) => r.name.trim() || r.car?.trim());
  const ordered = [...filled.filter((r) => !r.dnf), ...filled.filter((r) => r.dnf)];
  return ordered.map((r, i) => {
    const e = { pos: i + 1 };
    if (crew) {
      if (r.car?.trim()) e.car = r.car.trim();
      e.team = r.team;
      e.drivers = r.name.split(/[,/]/).map((s) => s.trim()).filter(Boolean);
    } else {
      e.driver = r.name.trim();
      e.team = r.team;
    }
    if (r.dnf) e.classified = false;
    return e;
  });
}

// Einträge → Formularzeilen (Gegenstück zu buildEntries)
export const toRows = (entries) => [...entries].sort((a, b) => a.pos - b.pos).map((e) => ({
  name: (e.drivers ?? [e.driver]).filter(Boolean).join(', '), team: e.team ?? '', car: e.car ?? '', dnf: e.classified === false,
}));

// Gibt eine Liste verständlicher Fehlermeldungen zurück (leer = alles in Ordnung)
export function checkEntries(entries, teamIds) {
  if (!Array.isArray(entries)) return ['Es wurden keine Einträge übergeben.'];
  const errors = [], seen = new Set();
  entries.forEach((e, i) => {
    const names = e.drivers ?? (e.driver ? [e.driver] : []);
    const where = `Platz ${e.pos ?? i + 1}`;
    if (!Number.isInteger(e.pos) || e.pos < 1) errors.push(`${where}: ungültige Position`);
    if (!names.length || names.some((n) => typeof n !== 'string' || !n.trim())) errors.push(`${where}: Fahrer fehlt`);
    if (!teamIds.includes(e.team)) errors.push(`${where}${names[0] ? ` (${names[0]})` : ''}: Team fehlt`);
    for (const n of names) {
      if (seen.has(n)) errors.push(`${n} ist doppelt eingetragen`);
      seen.add(n);
    }
  });
  return errors;
}

// Ersetzt eine Session eines Rennens. teamIds = Teams der bearbeiteten Klasse:
// Einträge anderer Klassen (WEC) bleiben stehen. Eine leere Liste löscht die Session.
export function mergeResult(results, eventId, session, entries, teamIds) {
  const next = structuredClone(results);
  const others = (next[eventId]?.[session] ?? []).filter((e) => !teamIds.includes(e.team));
  const list = [...others, ...entries];
  const event = { ...next[eventId] };
  if (list.length) event[session] = list; else delete event[session];
  if (Object.keys(event).length) next[eventId] = event; else delete next[eventId];
  return next;
}
