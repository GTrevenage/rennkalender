import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestLoop, usableWay } from '../scripts/lib-osm.mjs';

// Kleines Testgelände: Rechteck (~4,4 km) mit Abkürzung, Boxengasse und Kartbahn.
const P = { A: [0, 0], B: [0.02, 0], C: [0.02, 0.0018], D: [0, 0.0018], E: [0.01, 0], F: [0.01, 0.0018] };
let id = 0;
const way = (names, tags = {}) => ({
  type: 'way', id: ++id, nodes: names.map((n) => n.charCodeAt(0)),
  geometry: names.map((n) => ({ lon: P[n][0], lat: P[n][1] })),
  tags: { highway: 'raceway', sport: 'motor', ...tags },
});
const elements = [
  way(['A', 'E', 'B']), way(['B', 'C']), way(['C', 'F', 'D']), way(['D', 'A']),
  way(['E', 'F'], { name: 'Shortcut' }),
  way(['A', 'C'], { name: 'Pit Lane' }),
  way(['A', 'B'], { sport: 'karting' }),
];

test('Boxengasse und Kartbahn werden ignoriert', () => {
  assert.equal(usableWay(elements[5]), false);
  assert.equal(usableWay(elements[6]), false);
  assert.equal(usableWay(elements[0]), true);
});

test('Runde mit passender Länge wird gewählt (volle Runde statt Abkürzung)', () => {
  const full = bestLoop(elements, [0.01, 0.0009], 4.85);
  assert.ok(Math.abs(full.lengthKm - 4.85) < 0.1, `Länge ${full.lengthKm}`);
  const short = bestLoop(elements, [0.01, 0.0009], 2.63);
  assert.ok(short.lengthKm < 3, `Länge ${short.lengthKm}`);
});

test('Ohne passende Runde: abgelehnt statt falscher Umriss', () => {
  assert.equal(bestLoop(elements, [0.01, 0.0009], 9).rejected, true);
});
