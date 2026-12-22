import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildModel } from '../js/lib/data.js';
import { toIcs } from '../js/lib/ics.js';

const load = async (p) => JSON.parse(await readFile(new URL(`../data/${p}`, import.meta.url), 'utf8'));

async function realModel() {
  const seasons = await load('seasons.json');
  const perSeries = {};
  for (const s of seasons.series) {
    perSeries[s] = {
      calendar: await load(`${seasons.current}/${s}/calendar.json`),
      teams: await load(`${seasons.current}/${s}/teams.json`),
      results: await load(`${seasons.current}/${s}/results.json`),
    };
  }
  return buildModel({ year: seasons.current, series: await load('series.json'), circuits: await load('circuits.json'), perSeries, layouts: await load('layouts.json') });
}

test('echte Daten lassen sich zu einem Modell verbinden', async () => {
  const m = await realModel();
  assert.equal(m.events.length, 55);
  assert.ok(m.events.every((e, i) => i === 0 || m.events[i - 1].start <= e.start));
  // Bahrain: F1 und MotoGP-Katar am selben Wochenende
  const bahrain = m.byId['f1-2027-01-sakhir'];
  assert.ok(bahrain.sameWeekend.includes('motogp-2027-02-lusail'));
});

test('ICS-Export: Enddatum exklusiv, Sonderzeichen escaped', async () => {
  const m = await realModel();
  const ics = toIcs([m.byId['f1-2027-01-sakhir']], m.series, new Date('2026-11-29T00:00:00Z'));
  assert.match(ics, /DTSTART;VALUE=DATE:20270312/);
  assert.match(ics, /DTEND;VALUE=DATE:20270315/);
  assert.match(ics, /LOCATION:Bahrain International Circuit\\, Sakhir\\, Bahrain/);
});

test('fehlende Strecke wird klar gemeldet', () => {
  assert.throws(() => buildModel({ year: 2027, series: {}, circuits: {}, perSeries: { f1: { calendar: [{ id: 'x', circuit: 'nirgendwo' }] } } }), /nirgendwo/);
});

test('Layouts: Umriss im Rahmen, Motorrad-Variante als geliehen markiert', async () => {
  const { toPath } = await import('../scripts/build-layouts.mjs');
  const p = toPath([[0, 0], [0.01, 0], [0.01, 0.005], [0, 0]]);
  const nums = p.d.match(/-?\d+(\.\d+)?/g).map(Number);
  assert.ok(nums.every((n) => n >= 0 && n <= 400));
  assert.ok(p.d.endsWith('Z'));
  const m = await realModel();
  assert.equal(m.byId['f1-2027-10-silverstone'].shape.borrowed, false);
  assert.equal(m.byId['motogp-2027-13-silverstone'].shape.borrowed, true);
  assert.ok(m.byId['wec-2027-05-le-mans'].shape.start);
  assert.equal(m.byId['motogp-2027-21-adelaide'].shape, null);
});
