// Lokaler Webserver ohne Abhängigkeiten: npm run dev → http://localhost:5173
// Nimmt außerdem Ergebnisse von der Eingabeseite (eingabe.html) entgegen und speichert sie in data/.
import { createServer } from 'node:http';
import { readFile, rename, stat, writeFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkEntries, mergeResult } from '../js/lib/results.js';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dataDir = process.env.DATA_DIR ? resolve(process.env.DATA_DIR) : join(root, 'data');
const port = Number(process.env.PORT) || 5173;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8',
};
const json = (res, status, body) => res.writeHead(status, { 'content-type': types['.json'], 'cache-control': 'no-store' }).end(JSON.stringify(body));
const load = async (path) => JSON.parse(await readFile(join(dataDir, path), 'utf8'));

async function readBody(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 200_000) throw new Error('Anfrage zu groß');
  }
  return JSON.parse(text);
}

async function saveResult(req, res) {
  // Nur die eigene Eingabeseite darf speichern, keine fremde Website im selben Browser.
  if (![`http://localhost:${port}`, `http://127.0.0.1:${port}`].includes(req.headers.origin)) return json(res, 403, { errors: ['Nicht erlaubt'] });
  const { series, eventId, session, cls, entries } = await readBody(req);
  const { current, series: known } = await load('seasons.json');
  const info = (await load('series.json'))[series];
  if (!known.includes(series) || info?.source !== 'manual') return json(res, 400, { errors: ['Diese Serie wird nicht von Hand gepflegt.'] });
  const dir = `${current}/${series}`;
  const [calendar, teams, results] = await Promise.all(['calendar', 'teams', 'results'].map((f) => load(`${dir}/${f}.json`)));
  if (!calendar.some((e) => e.id === eventId)) return json(res, 400, { errors: ['Unbekanntes Rennen'] });
  if (!Object.hasOwn(info.scoring, session)) return json(res, 400, { errors: ['Unbekannte Session'] });
  const teamIds = teams.filter((t) => !info.classes || t.class === cls).map((t) => t.id);
  const errors = checkEntries(entries, teamIds);
  if (errors.length) return json(res, 400, { errors });
  // Erst in eine Zwischendatei schreiben, damit results.json bei einem Abbruch heil bleibt
  const file = join(dataDir, dir, 'results.json');
  await writeFile(`${file}.tmp`, JSON.stringify(mergeResult(results, eventId, session, entries, teamIds), null, 2) + '\n');
  await rename(`${file}.tmp`, file);
  json(res, 200, { ok: true });
}

let queue = Promise.resolve(); // Speichervorgänge nacheinander ausführen

createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (urlPath === '/api/status') return json(res, 200, { ok: true });
    if (urlPath === '/api/result' && req.method === 'POST') {
      queue = queue.then(() => saveResult(req, res)).catch((e) => json(res, 400, { errors: [e.message] }));
      return;
    }
    // URL-Pfad (immer mit "/") in einen Dateipfad im Projektordner umwandeln – funktioniert auch unter Windows.
    let file = urlPath.startsWith('/data/') ? resolve(dataDir, '.' + urlPath.slice(5)) : resolve(root, '.' + urlPath);
    if (![root, dataDir].some((d) => file === d || file.startsWith(d + sep))) { res.writeHead(403).end('Verboten'); return; }
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Nicht gefunden');
  }
}).listen(port, 'localhost', () => {
  console.log(`Rennkalender:         http://localhost:${port}`);
  console.log(`Ergebnisse eintragen: http://localhost:${port}/eingabe.html`);
  console.log('Beenden mit Strg+C');
});
