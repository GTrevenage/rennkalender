// Üblicher Ablauf eines Rennwochenendes, solange noch keine genauen Session-Zeiten eingetragen sind.
// Jeder Eintrag: [Tage vor dem Renntag, Name der Session]
import { day } from './dates.js';

const PLANS = {
  'f1/standard': [[2, '1. Training'], [2, '2. Training'], [1, '3. Training'], [1, 'Qualifying'], [0, 'Rennen']],
  'f1/sprint': [[2, '1. Training'], [2, 'Sprint-Qualifying'], [1, 'Sprint'], [1, 'Qualifying'], [0, 'Rennen']],
  'motogp/sprint': [[2, 'Training'], [1, 'Qualifying'], [1, 'Sprint'], [0, 'Rennen']],
};

// Liefert [{ day: 'Fr', name: '1. Training' }, …] oder [] (z. B. WEC, dort ist der Ablauf je Rennen anders).
export function weekendPlan(ev) {
  return (PLANS[`${ev.series}/${ev.format}`] ?? []).map(([before, name]) => {
    const d = day(ev.end);
    d.setDate(d.getDate() - before);
    return { day: d.toLocaleDateString('de-DE', { weekday: 'short' }), name };
  });
}

// Kurzfassung in einer Zeile: "Fr: Training · Sa: Qualifying, Sprint · So: Rennen"
export function weekendSummary(ev) {
  const days = new Map();
  for (const s of weekendPlan(ev)) {
    const name = s.name.replace(/^\d\. /, '');
    const list = days.get(s.day) ?? [];
    if (!list.includes(name)) list.push(name);
    days.set(s.day, list);
  }
  return [...days].map(([d, names]) => `${d}: ${names.join(', ')}`).join(' · ');
}
