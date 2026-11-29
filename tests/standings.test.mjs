import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStandings, pointsFor } from '../js/lib/standings.js';

const scoring = { race: [25, 18, 15], sprint: [8, 7, 6] };
const teams = [{ id: 'a', name: 'Team A' }, { id: 'b', name: 'Team B' }];
const calendar = [{ id: 'r1' }, { id: 'r2', pointsMultiplier: 2 }];

test('Punkte aus Schema, Multiplikator nur fürs Rennen', () => {
  assert.equal(pointsFor({ pos: 1 }, 'race', scoring, 2), 50);
  assert.equal(pointsFor({ pos: 1 }, 'sprint', scoring, 2), 8);
  assert.equal(pointsFor({ pos: 9 }, 'race', scoring), 0);
  assert.equal(pointsFor({ pos: 1, classified: false }, 'race', scoring), 0);
  assert.equal(pointsFor({ pos: 4, points: 12 }, 'race', scoring), 12);
});

test('Fahrer- und Teamwertung mit Siegen', () => {
  const results = {
    r1: { race: [{ pos: 1, driver: 'X', team: 'a' }, { pos: 2, driver: 'Y', team: 'b' }], sprint: [{ pos: 1, driver: 'Y', team: 'b' }] },
    r2: { race: [{ pos: 1, driver: 'Y', team: 'b' }, { pos: 2, driver: 'X', team: 'a' }] },
  };
  const st = computeStandings({ calendar, results, scoring, teams });
  assert.equal(st.racesCounted, 2);
  assert.deepEqual(st.drivers.map((d) => [d.name, d.points, d.wins]), [['Y', 76, 1], ['X', 61, 1]]);
  assert.deepEqual(st.teams.map((t) => [t.id, t.points]), [['b', 76], ['a', 61]]);
});

test('Gleichstand: mehr Siege, dann Countback', () => {
  const results = {
    r1: { race: [{ pos: 1, driver: 'A', team: 'a', points: 10 }, { pos: 2, driver: 'B', team: 'b', points: 10 }] },
  };
  const st = computeStandings({ calendar, results, scoring, teams });
  assert.equal(st.drivers[0].name, 'A');
});

test('Leere Saison: alle Teams mit 0 Punkten', () => {
  const st = computeStandings({ calendar, results: {}, scoring, teams });
  assert.equal(st.racesCounted, 0);
  assert.equal(st.teams.length, 2);
  assert.ok(st.teams.every((t) => t.points === 0));
});
