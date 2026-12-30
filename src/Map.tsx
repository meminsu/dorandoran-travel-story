import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { Stop } from "./trip";
import { paintMap } from "./KoreanMap";

// Check HTTP status before decoding: an error response can itself be a valid image.
class TravelTiles extends L.GridLayer {
  private pending = new WeakMap<HTMLElement, AbortController>();

  cancel(tile: HTMLElement) {
    this.pending.get(tile)?.abort();
  }

  protected createTile(coords: L.Coords, done: L.DoneCallback) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 256;
    const controller = new AbortController();
    this.pending.set(tile, controller);
    const { x, y, z } = coords;
    const center = L.CRS.EPSG3857.pointToLatLng(
      L.point(x * 256 + 128, y * 256 + 128),
      z,
    );
    const urls = [
      `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`,
    ];
    if (
      z >= 8 &&
      center.lat > 24 &&
      center.lat < 46 &&
      center.lng > 128 &&
      center.lng < 146 &&
      (center.lng > 130 || center.lat < 29)
    ) {
      urls.unshift(
        `https://cyberjapandata.gsi.go.jp/xyz/std/${z}/${x}/${y}.png`,
      );
    }
    const draw = async () => {
      try {
        await paintMap(tile, x, y, z, controller.signal);
        if (!controller.signal.aborted) done(undefined, tile);
        return;
      } catch {
        tile.width = tile.height = 256;
      }
      for (const url of urls) {
        if (controller.signal.aborted) return;
        const timeout = new AbortController();
        const timer = setTimeout(() => timeout.abort(), 5500);
        const cancel = () => timeout.abort();
        controller.signal.addEventListener("abort", cancel);
        try {
          const response = await fetch(url, { signal: timeout.signal });
          if (!response.ok) continue;
          const bitmap = await createImageBitmap(await response.blob());
          try {
            if (bitmap.width !== 256 || bitmap.height !== 256) continue;
            tile.getContext("2d")!.drawImage(bitmap, 0, 0);
            tile.dataset.provider = url.includes("gsi.go.jp") ? "gsi" : "esri";
          } finally {
            bitmap.close();
          }
        } catch {
          continue;
        } finally {
          clearTimeout(timer);
          controller.signal.removeEventListener("abort", cancel);
        }
        if (!controller.signal.aborted) done(undefined, tile);
        return;
      }
      if (!controller.signal.aborted) done(new Error("지도 로드 실패"), tile);
    };
    void draw();
    return tile;
  }
}

export function useMap() {
  const node = useRef<HTMLDivElement>(null),
    [map, setMap] = useState<L.Map>(),
    [status, msg] = useState("지도를 불러오고 있어요…");
  useEffect(() => {
    const el = node.current!,
      m = L.map(el, {
        zoomControl: false,
        zoomAnimation: false,
        attributionControl: false,
      });
    L.control
      .zoom({ position: "topright", zoomInTitle: "확대", zoomOutTitle: "축소" })
      .addTo(m);
    const credits = L.control.attribution({ prefix: false }).addTo(m);
    let live = true;
    const tiles = new TravelTiles({
      maxZoom: 19,
      maxNativeZoom: 18,
      minZoom: 1,
      updateWhenIdle: true,
      attribution:
        '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap 기여자</a> · <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html" target="_blank" rel="noopener">일본 국토교통성 철도 자료 가공</a> · <a href="https://project-osrm.org/" target="_blank" rel="noopener">OSRM</a>',
    });
    const failed = new Set<HTMLElement>();
    const update = () => {
      if (live)
        msg(
          failed.size
            ? "일부 지도를 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요."
            : "",
        );
    };
    tiles
      .on("tileunload", (e) => {
        tiles.cancel(e.tile);
        if (failed.delete(e.tile)) update();
      })
      .on("tileload", (e) => {
        if (e.tile.dataset.provider !== "openfreemap" && !el.dataset.fallback) {
          el.dataset.fallback = "true";
          credits.addAttribution("대체: 일본 국토지리원 · Esri, HERE, Garmin");
        }
        update();
      })
      .on("tileerror", (e) => {
        failed.add(e.tile);
        update();
      })
      .addTo(m);
    const obs = new ResizeObserver(() => m.invalidateSize());
    obs.observe(el);
    setMap(m);
    return () => {
      live = false;
      obs.disconnect();
      m.remove();
    };
  }, []);
  return {
    map,
    view: (
      <div className="mapbox">
        <div className="map" ref={node} />
        {status && (
          <small className="message" role="status">
            {status}
            {status.startsWith("일부") && (
              <button
                onClick={() =>
                  map?.eachLayer((layer) => {
                    if (layer instanceof TravelTiles) layer.redraw();
                  })
                }
              >
                다시 시도
              </button>
            )}
          </small>
        )}
      </div>
    ),
  };
}
export function Picker({
  pos,
  onChange,
}: {
  pos: Stop["pos"];
  onChange: (p: Stop["pos"]) => void;
}) {
  const { map, view } = useMap(),
    change = useRef(onChange);
  change.current = onChange;
  useEffect(() => {
    if (!map) return;
    map.setView(pos, 14);
    const click = (e: L.LeafletMouseEvent) => {
      const p = e.latlng.wrap();
      if (Math.abs(p.lat) <= 85) change.current([p.lat, p.lng]);
    };
    map.on("click", click);
    return () => {
      map.off("click", click);
    };
  }, [map]);
  useEffect(() => {
    if (!map) return;
    if (!map.getBounds().contains(pos)) map.setView(pos, 14);
    const marker = L.circleMarker(pos, {
      color: "#fff",
      weight: 3,
      fillColor: "#ff5926",
      fillOpacity: 1,
      radius: 10,
    }).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, pos]);
  return view;
}
