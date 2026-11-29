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

export function daysUntil(iso, now = new Date()) {
  return Math.max(0, Math.ceil((day(iso) - now) / 864e5));
}

// Überschneiden sich zwei Wochenenden (inklusive Randtage)?
export const overlaps = (a, b) => a.start <= b.end && a.end >= b.start;
