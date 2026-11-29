import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sessionsFromRace, entriesFrom, teamId } from '../scripts/fetch-f1.mjs';

test('Jolpica-Termine werden zu Sessions mit UTC-Zeit', () => {
  const race = {
    date: '2027-03-14', time: '15:00:00Z',
    FirstPractice: { date: '2027-03-12', time: '11:30:00Z' },
    SprintQualifying: { date: '2027-03-12', time: '15:30:00Z' },
    Sprint: { date: '2027-03-13', time: '12:00:00Z' },
    Qualifying: { date: '2027-03-13', time: '16:00:00Z' },
  };
  assert.deepEqual(sessionsFromRace(race).map((s) => s.name), ['1. Training', 'Sprint-Qualifying', 'Sprint', 'Qualifying', 'Rennen']);
  assert.equal(sessionsFromRace(race).at(-1).start, '2027-03-14T15:00:00Z');
});

test('Ergebnisse: Team-IDs gemappt, Ausfälle nicht klassifiziert', () => {
  const rows = entriesFrom([
    { position: '1', positionText: '1', points: '25', Driver: { givenName: 'A', familyName: 'B' }, Constructor: { constructorId: 'red_bull' } },
    { position: '20', positionText: 'R', points: '0', Driver: { givenName: 'C', familyName: 'D' }, Constructor: { constructorId: 'rb' } },
  ]);
  assert.deepEqual(rows[0], { pos: 1, driver: 'A B', team: 'red-bull', points: 25, classified: true });
  assert.equal(rows[1].team, 'racing-bulls');
  assert.equal(rows[1].classified, false);
  assert.equal(teamId('aston_martin'), 'aston-martin');
});
