import { VectorTile } from "@mapbox/vector-tile";
import Pbf from "pbf";

let template: Promise<string> | undefined;
async function endpoint() {
  const r = await fetch("https://tiles.openfreemap.org/planet", {
    signal: AbortSignal.timeout(5000),
  });
  if (!r.ok) throw Error();
  const url = (await r.json()).tiles[0];
  if (!url.startsWith("https://tiles.openfreemap.org/")) throw Error();
  return url as string;
}
// OpenMapTiles uses 512px at the equivalent Leaflet zoom. Reuse parent tiles at street level.
const recent = new Map<string, Promise<Uint8Array>>();
async function data(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(5500) });
  if (!response.ok) throw Error();
  return new Uint8Array(await response.arrayBuffer());
}
export async function vectorLayers(
  x: number,
  y: number,
  level: number,
  signal?: AbortSignal,
) {
  template ??= endpoint().catch((e) => {
    template = undefined;
    throw e;
  });
  const url = (await template)
    .replace("{z}", String(level))
    .replace("{x}", String(x))
    .replace("{y}", String(y));
  if (signal?.aborted) return;
  if (!recent.has(url)) {
    if (recent.size >= 36) recent.delete(recent.keys().next().value!);
    recent.set(
      url,
      data(url).catch((e) => {
        recent.delete(url);
        throw e;
      }),
    );
  }
  const bytes = await recent.get(url)!;
  if (signal?.aborted) return;
  return new VectorTile(new Pbf(bytes)).layers;
}
export async function paintMap(
  tile: HTMLCanvasElement,
  x: number,
  y: number,
  z: number,
  signal: AbortSignal,
) {
  const level = Math.min(14, z - 1),
    factor = 2 ** (z - level);
  const layers = await vectorLayers(
    Math.floor(x / factor),
    Math.floor(y / factor),
    level,
    signal,
  );
  if (!layers) return;
  if (!Object.keys(layers).length) throw Error();
  tile.width = tile.height = 512;
  const c = tile.getContext("2d")!;
  c.scale(2, 2);
  c.fillStyle = "#f6f4ed";
  c.fillRect(0, 0, 256, 256);
  const ox = (x % factor) * 256,
    oy = (y % factor) * 256;
  for (const id of [
    "landcover",
    "landuse",
    "park",
    "water",
    "waterway",
    "building",
    "transportation",
    "boundary",
  ]) {
    const l = layers[id];
    if (!l || (id === "building" && z < 15)) continue;
    for (let j = 0; j < l.length; j++) {
      const f = l.feature(j),
        k = String(f.properties.class),
        scale = (256 * factor) / f.extent;
      const green = [
        "park",
        "wood",
        "grass",
        "forest",
        "cemetery",
        "recreation_ground",
        "grassland",
        "garden",
        "meadow",
      ].includes(k);
      if (
        id === "landuse" &&
        !green &&
        !["industrial", "hospital", "school", "commercial"].includes(k)
      )
        continue;
      const rail = k === "rail" || k === "transit",
        major = ["motorway", "trunk", "primary", "secondary"].includes(k);
      if (id === "transportation" && !major && !rail && z < 12) continue;
      const path = new Path2D();
      for (const ring of f.loadGeometry())
        ring.forEach((point, n) => {
          const a = point.x * scale - ox,
            b = point.y * scale - oy;
          if (n === 0) path.moveTo(a, b);
          else path.lineTo(a, b);
        });
      c.setLineDash([]);
      if (f.type === 3) {
        c.fillStyle =
          id === "water"
            ? "#a5d6ec"
            : id === "building"
              ? "#e1dcd4"
              : green || id === "park" || id === "landcover"
                ? "#c7e5be"
                : k === "commercial"
                  ? "#f6e6db"
                  : "#e9e7e2";
        c.fill(path, "evenodd");
      } else if (f.type === 2) {
        if (id === "boundary" || rail) c.setLineDash([4, 3]);
        c.lineWidth =
          id === "waterway"
            ? 2
            : major
              ? Math.max(1.6, z - 11)
              : rail
                ? 1.6
                : z > 14
                  ? 2.3
                  : 1;
        c.strokeStyle =
          id === "waterway"
            ? "#a5d6ec"
            : id === "boundary"
              ? "#b6adc7"
              : rail
                ? "#a19b98"
                : major
                  ? "#f5c16b"
                  : "#fff";
        c.stroke(path);
      }
    }
  }
  c.setLineDash([]);
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.lineJoin = "round";
  c.lineWidth = 3.5;
  const used: number[][] = [],
    names: string[] = [];
  for (const id of [
    "aerodrome_label",
    "place",
    "poi",
    "water_name",
    "transportation_name",
  ]) {
    const l = layers[id];
    if (!l || (id === "poi" && z < 12)) continue;
    for (let j = 0; j < l.length; j++) {
      const f = l.feature(j),
        p = f.properties,
        scale = (256 * factor) / f.extent;
      const ko =
        p["name:ko"] ||
        p.name_ko ||
        (/[가-힣]/.test(String(p.name)) ? p.name : "");
      const name = String(
        ko ||
          ((id === "place" || id === "aerodrome_label") && p["name:en"]) ||
          "",
      );
      if (!name || name.length > 21 || names.includes(name)) continue;
      const line = f.loadGeometry()[0];
      if (!line?.length) continue;
      const pt = line[Math.floor(line.length / 2)],
        a = pt.x * scale - ox,
        b = pt.y * scale - oy;
      if (a < 0 || a >= 256 || b < 0 || b >= 256) continue;
      const main = id === "place" || id === "aerodrome_label";
      c.font = `${main ? 700 : 600} ${main ? 14 : 12}px Pretendard, sans-serif`;
      const w = c.measureText(name).width / 2 + 3,
        h = Math.max(w, Math.min(256 - w, a)),
        v = Math.max(10, Math.min(245, b));
      if (
        used.some(
          ([px, py, r]) =>
            Math.abs(px - h) < w + r + 4 && Math.abs(py - v) < 19,
        )
      )
        continue;
      used.push([h, v, w]);
      names.push(name);
      c.strokeStyle = "#fff";
      c.fillStyle = main ? "#263b54" : "#486078";
      c.strokeText(name, h, v);
      c.fillText(name, h, v);
    }
  }
  tile.dataset.provider = "openfreemap";
  tile.dataset.labels = names.join(", ");
}
