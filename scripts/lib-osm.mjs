// Setzt Streckenumrisse aus OpenStreetMap-Daten (Overpass-Export mit "out geom") zusammen.
// Rennstrecken sind in OSM in viele Wege zerlegt; dazu kommen Boxengassen, Kartbahnen und
// Varianten. Wir bauen daraus einen Graphen und suchen die Runde, deren Länge am besten passt.

const R = 6371000;
export function dist(a, b) {
  const [la1, lo1, la2, lo2] = [a[1], a[0], b[1], b[0]].map((x) => (x * Math.PI) / 180);
  const h = Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const lineLength = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);

// Wege, die sicher nicht zur Hauptstrecke gehören
const EXCLUDE_SPORT = /karting|motocross|drift/i;
const EXCLUDE_NAME = /pit|boxen|long ?lap|kart|drift|ドリフト|カート|junior|paddock|パドック|drag|แดรก/i;

export function usableWay(w) {
  const t = w.tags ?? {};
  if (t.highway !== 'raceway' || t.area === 'yes') return false;
  if (EXCLUDE_SPORT.test(t.sport ?? '')) return false;
  if (EXCLUDE_NAME.test(`${t.name ?? ''} ${t['name:en'] ?? ''} ${t.note ?? ''}`)) return false;
  return w.geometry?.length > 1;
}

// Wege an Kreuzungspunkten in Kanten zerlegen
function buildGraph(ways) {
  const use = new Map();
  for (const w of ways) for (const n of w.nodes) use.set(n, (use.get(n) ?? 0) + 1);
  const edges = [];
  for (const w of ways) {
    let start = 0;
    for (let i = 1; i < w.nodes.length; i++) {
      if (use.get(w.nodes[i]) > 1 || i === w.nodes.length - 1) {
        const pts = w.geometry.slice(start, i + 1).map((g) => [g.lon, g.lat]);
        edges.push({ a: w.nodes[start], b: w.nodes[i], pts, len: lineLength(pts) });
        start = i;
      }
    }
  }
  return edges;
}

// Alle einfachen Rundkurse bis maxLen suchen (Graphen sind klein, daher reicht eine Tiefensuche)
function findCycles(edges, maxLen, limit = 20000) {
  const adj = new Map();
  edges.forEach((e, i) => {
    for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) {
      if (!adj.has(x)) adj.set(x, []);
      adj.get(x).push({ to: y, i });
    }
  });
  const nodes = [...adj.keys()].sort((p, q) => p - q);
  const cycles = [];
  let steps = 0;
  for (const s of nodes) {
    const stack = [{ node: s, used: new Set(), visited: new Set([s]), path: [], len: 0 }];
    while (stack.length && steps++ < limit * 50) {
      const cur = stack.pop();
      for (const { to, i } of adj.get(cur.node)) {
        if (cur.used.has(i)) continue;
        const len = cur.len + edges[i].len;
        if (len > maxLen) continue;
        if (to === s) { cycles.push({ path: [...cur.path, { i, from: cur.node }], len }); continue; }
        if (to < s || cur.visited.has(to)) continue;
        stack.push({ node: to, used: new Set([...cur.used, i]), visited: new Set([...cur.visited, to]), path: [...cur.path, { i, from: cur.node }], len });
      }
      if (cycles.length > limit) break;
    }
  }
  return cycles;
}

function cyclePoints(cycle, edges) {
  const out = [];
  for (const { i, from } of cycle.path) {
    const e = edges[i];
    const pts = e.a === from ? e.pts : [...e.pts].reverse();
    out.push(...(out.length ? pts.slice(1) : pts));
  }
  return out;
}

/**
 * @param elements  Overpass-Elemente (Wege mit geometry)
 * @param center    [lon, lat] Streckenmittelpunkt
 * @param targetKm  bekannte Rundenlänge oder null (dann längste plausible Runde)
 */
export function bestLoop(elements, center, targetKm, radiusM = 3500) {
  const ways = elements.filter((w) => w.type === 'way' && usableWay(w) && w.geometry.some((g) => dist([g.lon, g.lat], center) < radiusM));
  if (!ways.length) return null;
  const edges = buildGraph(ways);
  const target = targetKm ? targetKm * 1000 : null;
  const cycles = findCycles(edges, target ? target * 1.25 : 8000).filter((c) => c.len > 1500);
  if (!cycles.length) return null;
  const best = target
    ? cycles.reduce((a, b) => (Math.abs(b.len - target) < Math.abs(a.len - target) ? b : a))
    : cycles.reduce((a, b) => (b.len > a.len ? b : a));
  if (target && Math.abs(best.len - target) / target > 0.08) return { rejected: true, lengthKm: best.len / 1000 };
  return { points: cyclePoints(best, edges), lengthKm: best.len / 1000 };
}
