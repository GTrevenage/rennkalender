import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countdown, daysUntil, utcOffset } from '../js/lib/dates.js';
import { weekendPlan, weekendSummary } from '../js/lib/weekend.js';

test('Countdown zählt Kalendertage, unabhängig von der Uhrzeit', () => {
  assert.equal(daysUntil('2027-03-05', new Date(2027, 2, 5, 8)), 0);
  assert.equal(daysUntil('2027-03-05', new Date(2027, 2, 4, 23)), 1);
  assert.equal(countdown('2027-03-05', new Date(2027, 2, 4, 8)), '1 Tag');
  assert.equal(countdown('2027-03-05', new Date(2027, 2, 6, 8)), 'Läuft');
});

test('Zeitverschiebung berücksichtigt das Datum', () => {
  assert.equal(utcOffset('Asia/Bahrain', '2027-03-14'), 'UTC+3');
  assert.equal(utcOffset('Europe/Berlin', '2027-07-11'), 'UTC+2');
});

test('Wochenendablauf je Serie, auch bei Rennen am Samstag', () => {
  assert.equal(weekendSummary({ series: 'motogp', format: 'sprint', end: '2027-03-07' }), 'Fr: Training · Sa: Qualifying, Sprint · So: Rennen');
  const vegas = weekendPlan({ series: 'f1', format: 'standard', end: '2027-11-20' });
  assert.deepEqual([vegas[0].day, vegas.at(-1).day], ['Do', 'Sa']);
  assert.deepEqual(weekendPlan({ series: 'wec', format: 'endurance', end: '2027-06-13' }), []);
});
