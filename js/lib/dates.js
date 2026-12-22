// Datums-Helfer. Kalendertage werden als lokale Mittagszeit geparst,
// damit Zeitzonen sie nie auf den Vortag verschieben.
export const day = (iso) => new Date(iso + 'T12:00:00');

const fmt = (d, o) => d.toLocaleDateString('de-DE', o);

export function formatRange(startIso, endIso) {
  const a = day(startIso), b = day(endIso);
  if (a.getMonth() === b.getMonth()) return `${a.getDate()}.–${fmt(b, { day: 'numeric', month: 'short' })}`;
  return `${fmt(a, { day: 'numeric', month: 'short' })} – ${fmt(b, { day: 'numeric', month: 'short' })}`;
}

export const formatLong = (iso) => fmt(day(iso), { weekday: 'short', day: 'numeric', month: 'long' });
export const monthName = (iso) => fmt(day(iso), { month: 'long' });

// Session-Zeit (ISO mit Offset oder Z) in der Zeitzone des Nutzers bzw. der Strecke.
export function formatSession(isoDateTime, timeZone) {
  return new Date(isoDateTime).toLocaleString('de-DE', {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone,
  });
}

// Heutiges Datum als JJJJ-MM-TT in der Zeitzone des Nutzers
export function today(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

// Ganze Kalendertage bis zum Datum (0 = heute oder schon vorbei)
export function daysUntil(iso, now = new Date()) {
  return Math.max(0, Math.round((day(iso) - day(today(now))) / 864e5));
}

export function countdown(iso, now = new Date()) {
  const n = daysUntil(iso, now);
  return n === 0 ? 'Läuft' : n === 1 ? '1 Tag' : `${n} Tage`;
}

// Zeitverschiebung einer Zeitzone am angegebenen Tag, z. B. "UTC+3"
export function utcOffset(timeZone, iso) {
  const part = new Intl.DateTimeFormat('en', { timeZone, timeZoneName: 'shortOffset' })
    .formatToParts(day(iso)).find((p) => p.type === 'timeZoneName').value;
  return part.replace('GMT', 'UTC');
}

// Überschneiden sich zwei Wochenenden (inklusive Randtage)?
export const overlaps = (a, b) => a.start <= b.end && a.end >= b.start;
