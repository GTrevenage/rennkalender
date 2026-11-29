import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStandings, pointsFor } from '../js/lib/standings.js';

const scoring = { race: [25, 18, 15], sprint: [8, 7, 6], race24h: [50, 36, 30], hyperpole: [1] };
const teams = [{ id: 'a', name: 'Team A' }, { id: 'b', name: 'Team B' }];
const calendar = [{ id: 'r1' }, { id: 'r2', pointsScale: 'race24h' }];

test('Punkte aus Schema; eigene Tabelle nur fürs Hauptrennen', () => {
  assert.equal(pointsFor({ pos: 1 }, 'race', scoring, 'race24h'), 50);
  assert.equal(pointsFor({ pos: 1 }, 'sprint', scoring, 'race24h'), 8);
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
  const results = { r1: { race: [{ pos: 1, driver: 'A', team: 'a', points: 10 }, { pos: 2, driver: 'B', team: 'b', points: 10 }] } };
  assert.equal(computeStandings({ calendar, results, scoring, teams }).drivers[0].name, 'A');
});

test('Leere Saison: alle Teams mit 0 Punkten', () => {
  const st = computeStandings({ calendar, results: {}, scoring, teams });
  assert.equal(st.racesCounted, 0);
  assert.ok(st.teams.length === 2 && st.teams.every((t) => t.points === 0));
});

test('WEC: Klassen getrennt, Crews teilen Punkte, Hersteller zählen nur die 2 besten Autos, Pole-Punkt', () => {
  const wecTeams = [
    { id: 'toyota', name: 'Toyota', class: 'hypercar' }, { id: 'ferrari', name: 'Ferrari', class: 'hypercar' },
    { id: 'manthey', name: 'Manthey', class: 'lmgt3' },
  ];
  const results = {
    r2: {
      hyperpole: [{ pos: 1, team: 'ferrari', drivers: ['F1', 'F2'] }, { pos: 1, team: 'manthey', drivers: ['G1'] }],
      race: [
        { pos: 1, team: 'toyota', drivers: ['T1', 'T2', 'T3'] },
        { pos: 2, team: 'toyota', drivers: ['T4'] },
        { pos: 3, team: 'toyota', drivers: ['T5'] },
        { pos: 4, team: 'ferrari', drivers: ['F1', 'F2'] },
        { pos: 1, team: 'manthey', drivers: ['G1'] },
      ],
    },
  };
  const hy = computeStandings({ calendar, results, scoring, teams: wecTeams, cls: 'hypercar', manufacturerCars: 2 });
  assert.deepEqual(hy.teams.map((t) => [t.id, t.points]), [['toyota', 86], ['ferrari', 1]]);
  assert.equal(hy.drivers.find((d) => d.name === 'T2').points, 50);
  assert.equal(hy.drivers.find((d) => d.name === 'F1').points, 1);
  assert.ok(!hy.drivers.some((d) => d.name === 'G1'));
  const gt = computeStandings({ calendar, results, scoring, teams: wecTeams, cls: 'lmgt3' });
  assert.deepEqual(gt.teams.map((t) => [t.id, t.points, t.wins]), [['manthey', 51, 1]]);
});
