// Erzeugt eine .ics-Datei (Ganztagestermine pro Rennwochenende) für Google/Apple Kalender.
const d = (iso, plusDays = 0) => {
  const t = new Date(iso + 'T12:00:00Z');
  t.setUTCDate(t.getUTCDate() + plusDays);
  return t.toISOString().slice(0, 10).replace(/-/g, '');
};
const text = (s) => String(s).replace(/[\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');

export function toIcs(events, seriesInfo, stamp = new Date()) {
  const now = stamp.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rennkalender//DE', 'CALSCALE:GREGORIAN'];
  for (const e of events) {
    lines.push('BEGIN:VEVENT',
      `UID:${e.id}@rennkalender`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${d(e.start)}`,
      `DTEND;VALUE=DATE:${d(e.end, 1)}`,
      `SUMMARY:${text(`${seriesInfo[e.series].short}: ${e.name}`)}`,
      `LOCATION:${text(`${e.circuitInfo.name}, ${e.circuitInfo.place}, ${e.circuitInfo.country}`)}`,
      'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
