import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildEntries, checkEntries, mergeResult, toRows } from '../js/lib/results.js';

test('Positionen aus der Reihenfolge, Ausfälle ans Ende, leere Zeilen weg', () => {
  const e = buildEntries([{ name: 'A', team: 'x', dnf: true }, { name: ' ', team: '' }, { name: 'B', team: 'y', dnf: false }]);
  assert.deepEqual(e, [{ pos: 1, driver: 'B', team: 'y' }, { pos: 2, driver: 'A', team: 'x', classified: false }]);
});

test('WEC-Crew: hin und zurück ohne Verlust', () => {
  const rows = [{ name: 'A, B, C', team: 'toyota', car: '#8', dnf: false }];
  const e = buildEntries(rows, { crew: true });
  assert.deepEqual(e, [{ pos: 1, car: '#8', team: 'toyota', drivers: ['A', 'B', 'C'] }]);
  assert.deepEqual(toRows(e), rows);
});

test('Fehler: fehlendes Team und doppelte Fahrer', () => {
  const errors = checkEntries([{ pos: 1, driver: 'A', team: 'x' }, { pos: 2, driver: 'A', team: '' }], ['x']);
  assert.equal(errors.length, 2);
  assert.deepEqual(checkEntries([{ pos: 1, driver: 'A', team: 'x' }], ['x']), []);
});

test('Speichern ersetzt nur die eigene Klasse, leere Liste löscht', () => {
  const old = { r1: { race: [{ pos: 1, team: 'gt' }, { pos: 1, team: 'hy' }] } };
  const next = mergeResult(old, 'r1', 'race', [{ pos: 1, team: 'hy2' }], ['hy', 'hy2']);
  assert.deepEqual(next.r1.race.map((e) => e.team), ['gt', 'hy2']);
  assert.equal(old.r1.race.length, 2);
  assert.deepEqual(mergeResult({ r1: { race: [{ pos: 1, team: 'a' }] } }, 'r1', 'race', [], ['a']), {});
});
