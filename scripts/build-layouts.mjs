// Erzeugt data/layouts.json (Streckenumrisse als SVG-Pfade) aus zwei Quellen:
//  1. bacinger/f1-circuits (MIT-Lizenz)            → quellen/f1-circuits/
//  2. OpenStreetMap über Overpass Turbo (ODbL)      → quellen/osm/*.json
// Aufruf: npm run build:layouts
// Die Overpass-Abfrage für Quelle 2 gibt `npm run build:layouts -- --query` aus.
import { readFile, writeFile, copyFile, readdir } from 'node:fs/promises';
import { bestLoop } from './lib-osm.mjs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));

// Unsere Strecken-ID → ID in f1-circuits. Neue Zuordnungen einfach hier ergänzen.
export const SOURCE_IDS = {
  bahrain: 'bh-2002', jeddah: 'sa-2021', 'albert-park': 'au-1953', suzuka: 'jp-1962',
  shanghai: 'cn-2004', miami: 'us-2022', villeneuve: 'ca-1978', monaco: 'mc-1929',
  portimao: 'pt-2008', silverstone: 'gb-1948', 'red-bull-ring': 'at-1969', spa: 'be-1925',
  hungaroring: 'hu-1986', monza: 'it-1922', madring: 'es-2026', baku: 'az-2016',
  istanbul: 'tr-2005', 'marina-bay': 'sg-2008', cota: 'us-2012', 'mexico-city': 'mx-1962',
  interlagos: 'br-1940', 'las-vegas': 'us-2023', lusail: 'qa-2004', 'yas-marina': 'ae-2009',
  catalunya: 'es-1991', mugello: 'it-1914', sepang: 'my-1999', 'buenos-aires': 'ar-1952',
  imola: 'it-1953',
};

// Strecken aus OpenStreetMap: unsere ID → [Längengrad, Breitengrad] ungefähr in der Streckenmitte.
// Neue Strecke: hier eintragen, Abfrage neu ausgeben lassen, in Overpass Turbo ausführen, exportieren.
export const OSM_CENTERS = {
  buriram: [103.085, 14.958], goiania: [-49.193, -16.718], jerez: [-6.034, 36.709],
  'le-mans-bugatti': [0.215, 47.956], assen: [6.524, 52.962], sachsenring: [12.689, 50.792],
  brno: [16.445, 49.204], misano: [12.683, 43.962], aragon: [-0.205, 41.078],
  motegi: [140.228, 36.532], mandalika: [116.304, -8.895], adelaide: [138.620, -34.931],
  valencia: [-0.630, 39.488], fuji: [138.927, 35.372],
};

export const overpassQuery = () => `[out:json][timeout:180];\n(\n${Object.values(OSM_CENTERS)
  .map(([lon, lat]) => `  way["highway"="raceway"](around:3000,${lat},${lon});`).join('\n')}\n);\nout geom;`;

const W = 400, H = 300, PAD = 16;

// Douglas-Peucker: entfernt Punkte, die den Umriss kaum verändern (kleinere Dateien)
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  let maxD = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], dx = b[0] - a[0], dy = b[1] - a[1];
    const d = dx || dy ? Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / Math.hypot(dx, dy) : Math.hypot(p[0] - a[0], p[1] - a[1]);
    if (d > maxD) { maxD = d; idx = i; }
  }
  if (maxD <= tol) return [a, b];
  return [...simplify(pts.slice(0, idx + 1), tol).slice(0, -1), ...simplify(pts.slice(idx), tol)];
}

// Längen-/Breitengrade → flache x/y-Koordinaten im Rahmen W×H, Seitenverhältnis bleibt erhalten.
export function toPath(coords, { withStart = true } = {}) {
  const lat0 = (coords.reduce((s, c) => s + c[1], 0) / coords.length) * Math.PI / 180;
  const pts = coords.map(([lon, lat]) => [lon * Math.cos(lat0), -lat]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((W - 2 * PAD) / (maxX - minX), (H - 2 * PAD) / (maxY - minY));
  const offX = (W - (maxX - minX) * scale) / 2, offY = (H - (maxY - minY) * scale) / 2;
  const closed = coords.length > 2 && coords[0][0] === coords.at(-1)[0] && coords[0][1] === coords.at(-1)[1];
  const xy = simplify(pts.map(([x, y]) => [(x - minX) * scale + offX, (y - minY) * scale + offY]), 0.35)
    .map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]);
  const d = 'M' + xy.map((p) => p.join(' ')).join('L') + (closed ? 'Z' : '');
  // Startmarkierung: erster Punkt plus Richtung zum nächsten Punkt
  const [a, b] = xy;
  const angle = +(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI).toFixed(1);
  return { viewBox: `0 0 ${W} ${H}`, d, start: withStart ? { x: a[0], y: a[1], angle } : null };
}

async function findSourceDir() {
  const base = join(root, 'quellen', 'f1-circuits');
  const entries = await readdir(base, { withFileTypes: true }).catch(() => []);
  const sub = entries.find((e) => e.isDirectory());
  for (const dir of [base, sub && join(base, sub.name)].filter(Boolean)) {
    try { await readFile(join(dir, 'f1-circuits.geojson')); return dir; } catch { /* weiter */ }
  }
  throw new Error('quellen/f1-circuits/…/f1-circuits.geojson nicht gefunden. Repo als ZIP laden und dort entpacken (siehe README).');
}

async function loadOsm() {
  const dir = join(root, 'quellen', 'osm');
  const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith('.json'));
  const elements = [];
  for (const f of files) elements.push(...(JSON.parse(await readFile(join(dir, f), 'utf8')).elements ?? []));
  return elements;
}

async function main() {
  if (process.argv.includes('--query')) { console.log(overpassQuery()); return; }
  const dir = await findSourceDir();
  const geo = JSON.parse(await readFile(join(dir, 'f1-circuits.geojson'), 'utf8'));
  const byId = Object.fromEntries(geo.features.map((f) => [f.properties.id, f]));
  const circuits = JSON.parse(await readFile(join(root, 'data', 'circuits.json'), 'utf8'));

  const layouts = {};
  const missing = [];
  for (const id of Object.keys(circuits)) {
    const f = byId[SOURCE_IDS[id]];
    if (!f) { missing.push(id); continue; }
    const coords = f.geometry.type === 'LineString' ? f.geometry.coordinates : f.geometry.coordinates.flat();
    layouts[id] = {
      ...toPath(coords),
      config: 'gp',
      sourceName: f.properties.Name,
      sourceLengthKm: f.properties.length ? f.properties.length / 1000 : null,
      source: 'f1-circuits',
    };
  }

  // Fertige Runden aus OSM-Relationen (z. B. Le Mans: führt über Landstraßen, daher nicht automatisch auffindbar).
  // Die Punkte beginnen an Start/Ziel und laufen in Fahrtrichtung.
  const loops = JSON.parse(await readFile(join(root, 'scripts', 'osm-loops.json'), 'utf8'));
  for (const [id, loop] of Object.entries(loops)) {
    if (!missing.includes(id)) continue;
    layouts[id] = { ...toPath(loop.points), config: 'gp', sourceName: circuits[id].name, sourceLengthKm: loop.lengthKm, source: 'osm' };
    missing.splice(missing.indexOf(id), 1);
  }

  // Quelle 2: OpenStreetMap für alles, was noch fehlt
  const osm = await loadOsm();
  if (!osm.length) console.log('Keine OSM-Daten in quellen/osm/ – nur f1-circuits verwendet.');
  for (const id of [...missing]) {
    if (!osm.length || !OSM_CENTERS[id]) continue;
    const L = circuits[id].layouts;
    const config = L.moto ? 'moto' : 'gp';
    const loop = bestLoop(osm, OSM_CENTERS[id], L[config].lengthKm);
    if (!loop) continue;
    if (loop.rejected) { console.log(`${id}: beste Runde ${loop.lengthKm.toFixed(3)} km passt nicht zur Länge, übersprungen`); continue; }
    layouts[id] = { ...toPath(loop.points, { withStart: false }), config, sourceName: circuits[id].name, sourceLengthKm: +loop.lengthKm.toFixed(3), source: 'osm' };
    missing.splice(missing.indexOf(id), 1);
  }

  await writeFile(join(root, 'data', 'layouts.json'), JSON.stringify(layouts, null, 1) + '\n');
  await copyFile(join(dir, 'LICENSE.md'), join(root, 'data', 'layouts', 'LICENSE-f1-circuits.md'));
  const n = (s) => Object.values(layouts).filter((l) => l.source === s).length;
  console.log(`${Object.keys(layouts).length} Layouts erzeugt (f1-circuits: ${n('f1-circuits')}, OpenStreetMap: ${n('osm')}).`);
  if (missing.length) console.log(`Ohne Layout (${missing.length}): ${missing.join(', ')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
