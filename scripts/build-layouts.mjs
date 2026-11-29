// Erzeugt data/layouts.json (Streckenumrisse als SVG-Pfade) aus dem Open-Source-Repo
// bacinger/f1-circuits (MIT-Lizenz). Aufruf: npm run build:layouts
//
// Vorher: github.com/bacinger/f1-circuits als ZIP laden und nach quellen/f1-circuits/ entpacken.
import { readFile, writeFile, copyFile, readdir } from 'node:fs/promises';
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

const W = 400, H = 300, PAD = 16;

// Längen-/Breitengrade → flache x/y-Koordinaten im Rahmen W×H, Seitenverhältnis bleibt erhalten.
export function toPath(coords) {
  const lat0 = (coords.reduce((s, c) => s + c[1], 0) / coords.length) * Math.PI / 180;
  const pts = coords.map(([lon, lat]) => [lon * Math.cos(lat0), -lat]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((W - 2 * PAD) / (maxX - minX), (H - 2 * PAD) / (maxY - minY));
  const offX = (W - (maxX - minX) * scale) / 2, offY = (H - (maxY - minY) * scale) / 2;
  const xy = pts.map(([x, y]) => [+((x - minX) * scale + offX).toFixed(1), +((y - minY) * scale + offY).toFixed(1)]);
  const closed = coords.length > 2 && coords[0][0] === coords.at(-1)[0] && coords[0][1] === coords.at(-1)[1];
  const d = 'M' + xy.map((p) => p.join(' ')).join('L') + (closed ? 'Z' : '');
  // Startmarkierung: erster Punkt plus Richtung zum nächsten Punkt
  const [a, b] = xy;
  const angle = +(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI).toFixed(1);
  return { viewBox: `0 0 ${W} ${H}`, d, start: { x: a[0], y: a[1], angle } };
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

async function main() {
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

  await writeFile(join(root, 'data', 'layouts.json'), JSON.stringify(layouts, null, 1) + '\n');
  await copyFile(join(dir, 'LICENSE.md'), join(root, 'data', 'layouts', 'LICENSE-f1-circuits.md'));
  console.log(`${Object.keys(layouts).length} Layouts erzeugt.`);
  if (missing.length) console.log(`Ohne Layout (${missing.length}): ${missing.join(', ')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
