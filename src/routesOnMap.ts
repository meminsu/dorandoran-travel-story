import TinyQueue from "tinyqueue";
import type { Stop } from "./trip";
import japanData from "./japanRail";
import { vectorLayers } from "./KoreanMap";

type Pos = Stop["pos"];
type Part = { points: Pos[]; link?: boolean };
export type Journey = {
  parts: Part[];
  source: "road" | "rail" | "direct" | "unavailable";
};
type Node = { pos: Pos; station: boolean; edges: Edge[] };
type Edge = Part & { to: Node; length: number; metro: boolean };
type Visit = { node: Node; cost: number; via?: Edge; prev?: Visit };

const distance = (a: Pos, b: Pos) =>
  Math.hypot(
    a[0] - b[0],
    (a[1] - b[1]) * Math.cos(((a[0] + b[0]) * Math.PI) / 360),
  ) * 111195;
const length = (path: Pos[]) =>
  path.reduce((n, p, i) => (i ? n + distance(path[i - 1], p) : 0), 0);
function connect(
  a: Node,
  b: Node,
  points: Pos[],
  metro: boolean,
  link = false,
) {
  const meters = length(points);
  a.edges.push({ to: b, points, length: meters, metro, link });
  b.edges.push({
    to: a,
    points: points.slice().reverse(),
    length: meters,
    metro,
    link,
  });
}

// Section endpoints keep the original network topology. Only nearby station
// endpoints may transfer; two tracks crossing on the map are not a junction.
async function japanNetwork() {
  const bytes = Uint8Array.from(atob(japanData), (s) => s.charCodeAt(0));
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const sections: number[][] = await new Response(stream).json();
  const nodes = new Map<number, Node>();
  function node(pos: Pos, station: number) {
    const id = Math.round(pos[0] * 1e5) * 20_000_000 + Math.round(pos[1] * 1e5);
    let n = nodes.get(id);
    if (!n) {
      n = { pos, station: !!station, edges: [] };
      nodes.set(id, n);
    }
    return n;
  }
  for (const [flags, lat, lng, ...steps] of sections) {
    let y = lat,
      x = lng;
    const path: Pos[] = [[y / 1e5, x / 1e5]];
    for (let k = 0; k < steps.length; k += 2) {
      y += steps[k];
      x += steps[k + 1];
      path.push([y / 1e5, x / 1e5]);
    }
    connect(
      node(path[0], flags & 2),
      node(path[path.length - 1], flags & 4),
      path,
      !!(flags & 1),
    );
  }
  const stations = [...nodes.values()]
    .filter((n) => n.station)
    .sort((a, b) => a.pos[0] - b.pos[0]);
  for (let i = 0; i < stations.length; i++) {
    const a = stations[i];
    for (let j = i + 1; j < stations.length; j++) {
      const b = stations[j];
      if (b.pos[0] - a.pos[0] > 0.0036) break;
      if (distance(a.pos, b.pos) < 380 && !a.edges.some((e) => e.to === b))
        connect(a, b, [a.pos, b.pos], false, true);
    }
  }
  return stations;
}
let network: Promise<Node[]> | undefined;
// Where no local station graph is available, trace nearby rail geometries
// from the same vector source as the basemap. Limit work on large regions.
async function localTracks(a: Pos, b: Pos, metro: boolean): Promise<Node[]> {
  const z = metro ? 14 : distance(a, b) < 15000 ? 12 : 10,
    n = 2 ** z;
  const project = ([lat, lng]: Pos) => [
    ((lng + 180) * n) / 360,
    ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * n) / 2,
  ];
  const [x1, y1] = project(a),
    [x2, y2] = project(b);
  const left = Math.floor(Math.min(x1, x2) - 0.06),
    right = Math.floor(Math.max(x1, x2) + 0.06);
  const top = Math.floor(Math.min(y1, y2) - 0.06),
    bottom = Math.floor(Math.max(y1, y2) + 0.06);
  if ((right - left + 1) * (bottom - top + 1) > 9) return [];
  const nodes = new Map<string, Node>();
  const node = (pos: Pos) => {
    const key = pos.map((v) => Math.round(v * 10000)).join(":");
    let result = nodes.get(key);
    if (!result) {
      result = { pos, station: true, edges: [] };
      nodes.set(key, result);
    }
    return result;
  };
  async function tile(x: number, y: number) {
    const layer = (await vectorLayers(x, y, z))?.transportation;
    if (!layer) return;
    for (let i = 0; i < layer.length; i++) {
      const feature = layer.feature(i),
        p = feature.properties;
      if (
        feature.type !== 2 ||
        !["rail", "transit"].includes(String(p.class)) ||
        p.service
      )
        continue;
      const subway = p.subclass === "subway" || p.subclass === "light_rail";
      if (metro && !subway) continue;
      for (const line of feature.loadGeometry()) {
        let prev: Node | undefined;
        for (const v of line) {
          const lat =
            (Math.atan(
              Math.sinh(Math.PI * (1 - (2 * (y + v.y / feature.extent)) / n)),
            ) *
              180) /
            Math.PI;
          const next = node([
            lat,
            ((x + v.x / feature.extent) * 360) / n - 180,
          ]);
          if (prev && prev !== next)
            connect(prev, next, [prev.pos, next.pos], subway);
          prev = next;
        }
      }
    }
  }
  const requests: Promise<void>[] = [];
  for (let x = left; x <= right; x++)
    for (let y = top; y <= bottom; y++) requests.push(tile(x, y));
  await Promise.all(requests);
  const vertices = [...nodes.values()].sort((a, b) => a.pos[0] - b.pos[0]);
  // Merged lines are clipped at tile boundaries. Join neighboring edges there.
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    for (let j = i + 1; j < vertices.length; j++) {
      const b = vertices[j];
      if (b.pos[0] - a.pos[0] > 0.00065) break;
      if (distance(a.pos, b.pos) < 65 && !a.edges.some((e) => e.to === b))
        connect(a, b, [a.pos, b.pos], metro, true);
    }
  }
  return vertices;
}
function railPath(
  stations: Node[],
  a: Pos,
  b: Pos,
  metro: boolean,
): Part[] | undefined {
  const direct = distance(a, b);
  const nearby = (p: Pos) =>
    stations
      .map((node) => ({ node, walk: distance(p, node.pos) }))
      .filter(
        ({ node, walk }) =>
          walk < Math.min(2600, direct * 0.65) &&
          (!metro || node.edges.some((e) => e.metro)),
      )
      .sort((l, r) => l.walk - r.walk)
      .slice(0, 18);
  const starts = nearby(a),
    goals = new Map(nearby(b).map(({ node, walk }) => [node, walk]));
  if (!goals.size || !starts.length) return;
  const queue = new TinyQueue<Visit>(
    starts.map(({ node, walk }) => ({ node, cost: walk * 4 })),
    (l, r) => l.cost - r.cost,
  );
  const seen = new Set<Node>();
  let best: Visit | undefined,
    limit = direct * 5 + 3000;
  while (queue.length) {
    const v = queue.pop()!;
    if (v.cost >= limit) break;
    if (seen.has(v.node)) continue;
    seen.add(v.node);
    const end = goals.get(v.node);
    if (end !== undefined && v.via && v.cost + end * 4 < limit) {
      best = v;
      limit = v.cost + end * 4;
    }
    for (const e of v.node.edges) {
      if (seen.has(e.to)) continue;
      const extra = e.link
        ? e.length * 4 + 650
        : e.length * (metro && !e.metro ? 3 : 1);
      queue.push({ node: e.to, cost: v.cost + extra, via: e, prev: v });
    }
  }
  if (!best) return;
  const legs: Part[] = [{ points: [best.node.pos, b], link: true }];
  let track = 0;
  while (best.prev && best.via) {
    const e = best.via;
    if (!e.link) track += e.length;
    legs.unshift({ points: e.points, link: e.link });
    best = best.prev;
  }
  if (track < direct * 0.28) return;
  legs.unshift({ points: [a, best.node.pos], link: true });
  return legs.reduce<Part[]>((parts, leg) => {
    const last = parts.at(-1);
    if (last && last.link === leg.link)
      last.points.push(...leg.points.slice(1));
    else parts.push({ ...leg, points: leg.points.slice() });
    return parts;
  }, []);
}

let roadQueue = Promise.resolve();
async function drive(a: Pos, b: Pos) {
  const ahead = roadQueue;
  roadQueue = ahead.then(
    () => new Promise<void>((resolve) => setTimeout(resolve, 1100)),
  );
  await ahead;
  const url = `https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`;
  const r = await fetch(url, { signal: AbortSignal.timeout(5500) });
  if (!r.ok) throw Error();
  const coords: Pos[] = (await r.json()).routes[0].geometry.coordinates;
  const path: Pos[] = coords.map(([lng, lat]) => [lat, lng]);
  if (
    path.length < 2 ||
    distance(a, path[0]) > 3000 ||
    distance(b, path.at(-1)!) > 3000
  )
    throw Error();
  return [
    { points: [a, path[0]], link: true },
    { points: path },
    { points: [path.at(-1)!, b], link: true },
  ];
}

const cache = new Map<string, Promise<Journey>>();
export function route(from: Stop, to: Stop): Promise<Journey> {
  const a = from.pos,
    b = to.pos,
    mode = to.mode;
  const direct: Part[] = [{ points: [a, b] }];
  if (mode === "비행기" || mode === "도보" || distance(a, b) < 25)
    return Promise.resolve({ source: "direct", parts: direct });
  const key = JSON.stringify([a, b, mode]);
  const old = cache.get(key);
  if (old) return old;
  const get = async (): Promise<Journey> => {
    try {
      if (mode === "자동차")
        return { source: "road", parts: await drive(a, b) };
      const inJapan = ([lat, lng]: Pos) =>
        lat > 24 &&
        lat < 46 &&
        lng > 128 &&
        lng < 146 &&
        (lng > 130 || lat < 30);
      const metro = mode === "지하철";
      const stations =
        inJapan(a) && inJapan(b)
          ? await (network ??= japanNetwork())
          : await localTracks(a, b, metro);
      const parts =
        railPath(stations, a, b, metro) ??
        (metro ? railPath(stations, a, b, false) : undefined);
      if (parts) return { source: "rail", parts };
    } catch {
      /* Preserve playback if the route provider is unavailable. */
    }
    return { source: "unavailable", parts: direct };
  };
  if (cache.size > 200) cache.delete(cache.keys().next().value!);
  const result = get();
  cache.set(key, result);
  void result.then((j) => {
    if (j.source === "unavailable") setTimeout(() => cache.delete(key), 60000);
  });
  return result;
}

// Sample by cumulative distance, not vertex count: curves often have far more
// points than straight tracks and should not make the vehicle crawl.
export function follow(points: Pos[]) {
  const cumulative = [0];
  for (let i = 1; i < points.length; i++)
    cumulative.push(cumulative[i - 1] + distance(points[i - 1], points[i]));
  const total = cumulative.at(-1)!;
  return (fraction: number): Pos => {
    if (fraction >= 1) return points.at(-1)!;
    const target = fraction * total;
    let lo = 0,
      hi = points.length - 1;
    while (hi - lo > 1) {
      const mid = (hi + lo) >> 1;
      if (cumulative[mid] <= target) lo = mid;
      else hi = mid;
    }
    const f =
      (target - cumulative[lo]) / (cumulative[hi] - cumulative[lo] || 1);
    const a = points[lo],
      b = points[hi];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  };
}
