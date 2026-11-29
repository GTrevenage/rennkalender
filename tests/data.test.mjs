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
  return buildModel({ year: seasons.current, series: await load('series.json'), circuits: await load('circuits.json'), perSeries });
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
