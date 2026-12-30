import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import L from "leaflet";
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  GripHorizontal,
  Home,
  Pause,
  Play,
  RotateCcw,
  Route,
  Stamp,
  BookOpen,
  X,
} from "lucide-react";
import { label,date, type Trip } from "./trip";
import { useMap } from "./Map";
import { Family, Plane } from "../Pixel";
import Weather from "./Weather";
import Guide from "./Guide";
import { follow, route, type Journey } from "../routesOnMap";

export default function Tour({
  t,
  back,
  update,
  startBook,
}: {
  t: Trip;
  back: () => void;
  update: (trip: Trip) => void;
  startBook: boolean;
}) {
  const book = useRef<HTMLDialogElement>(null);
  const [ratio, resize] = useState(48);
  const panel = useRef<HTMLElement>(null);
  const drag = useRef<{ y: number; start: number; height: number } | null>(
    null,
  );
  const adjust = (n: number) =>
    resize(Math.max(25, Math.min(73, Math.round(n))));
  const [cheering, cheer] = useState(false);
  useEffect(() => {
    if (!cheering) return;
    const id = setTimeout(() => cheer(false), 1650);
    return () => clearTimeout(id);
  }, [cheering]);
  useEffect(() => {
    if (startBook) book.current?.showModal();
  }, [startBook]);
  const { map, view } = useMap(),
    [target] = useState(() => document.createElement("div"));
  const [index, select] = useState(0),
    [running, play] = useState(!startBook),
    [ended, end] = useState(false),
    [moving, move] = useState(false);
  const [journey, setJourney] = useState<Journey>(),
    [wide, setWide] = useState(false);
  const elapsed = useRef(0),
    singleStep = useRef(false),
    origin = useRef(0),
    progress = useRef<HTMLProgressElement>(null);
  const all = t.days.flat(),
    stop = all[index],
    before = all[origin.current],
    travelMode = moving && index < origin.current ? before.mode : stop.mode,
    day = t.days.findIndex((d) => d.includes(stop)),
    places = t.days[day],
    i = places.indexOf(stop);
  const jump = (next: number, animate = false) => {
    panel.current?.scrollTo(0, 0);
    cheer(false);
    setWide(false);
    setJourney(undefined);
    singleStep.current = animate && (!running || singleStep.current);
    origin.current = animate ? index : next;
    elapsed.current = 0;
    end(false);
    select(next);
    move(animate);
    play(animate);
  };
  useEffect(() => {
    if (!moving) return;
    let active = true;
    const reverse = origin.current > index;
    void route(reverse ? stop : before, reverse ? before : stop).then(
      (result) => {
        if (active)
          setJourney(
            reverse
              ? {
                  ...result,
                  parts: result.parts
                    .slice()
                    .reverse()
                    .map((part) => ({
                      ...part,
                      points: part.points.slice().reverse(),
                    })),
                }
              : result,
          );
      },
    );
    return () => {
      active = false;
    };
  }, [moving, index]);
  useEffect(() => {
    if (!map) return;
    const group = L.layerGroup().addTo(map);
    let active = true;
    const bounds = L.latLngBounds(places.map((s) => s.pos));
    const frame = () =>
      map.fitBounds(bounds, { padding: [45, 55], maxZoom: 15, animate: false });
    if (wide) frame();
    const paths = places.slice(1).map(async (destination, j) => {
      const path = await route(places[j], destination);
      if (!active) return;
      for (const part of path.parts) {
        for (const pos of part.points) bounds.extend(pos);
        if (
          moving &&
          ((j === i - 1 && index > origin.current) ||
            (j === i && index < origin.current))
        )
          continue;
        L.polyline(part.points, {
          color: part.link ? "#6c568e" : j < i ? "#f25c23" : "#293d62",
          weight: part.link ? 3 : 4,
          dashArray: part.link
            ? "2 6"
            : path.source === "unavailable" || j >= i
              ? "6 7"
              : undefined,
          interactive: false,
          smoothFactor: 0.3,
        }).addTo(group);
      }
    });
    void Promise.all(paths).then(() => {
      if (active && wide) frame();
    });
    return () => {
      active = false;
      group.remove();
    };
  }, [map, places, i, moving, wide]);
  useEffect(() => {
    if (!map) return;
    if (map.getZoom() !== undefined) map.stop();
    const g = L.layerGroup().addTo(map);
    places.forEach((p, j) =>
      L.marker(p.pos, {
        title: p.name,
        alt: p.name,
        zIndexOffset: j === i ? 500 : 0,
        icon: L.divIcon({
          className: "pin" + (j === i ? " current" : ""),
          html: String(j + 1),
          iconSize: [32, 32],
        }),
      })
        .addTo(g)
        .on("click", () => jump(all.indexOf(p))),
    );
    const points = journey?.parts.flatMap((part) => part.points) ?? [
      before.pos,
      stop.pos,
    ];
    if (moving && journey) {
      if (!wide)
        map.fitBounds(L.latLngBounds(points), {
          padding: [62, 70],
          maxZoom: 16,
          animate: false,
        });
      for (const part of journey.parts) {
        L.polyline(part.points, {
          color: "#fff",
          weight: 8,
          opacity: 0.85,
          interactive: false,
          smoothFactor: 0.3,
        }).addTo(g);
        L.polyline(part.points, {
          color: part.link ? "#6c568e" : "#fa5823",
          weight: 5,
          dashArray: part.link
            ? "2 6"
            : journey.source === "unavailable"
              ? "8 8"
              : undefined,
          interactive: false,
          smoothFactor: 0.3,
          className: part.link ? "access-path" : "travel-path",
        }).addTo(g);
      }
    } else if (
      !moving &&
      !wide &&
      map.getZoom() &&
      elapsed.current === 0 &&
      !matchMedia("(prefers-reduced-motion:reduce)").matches
    ) {
      map.flyTo(stop.pos, 14, { duration: 0.85 });
    } else if (!moving && !wide) map.setView(stop.pos, 14);
    const marker = L.marker(moving ? before.pos : stop.pos, {
      interactive: false,
      keyboard: false,
      zIndexOffset: 2000,
      icon: L.divIcon({ html: target, className: "sprite", iconSize: [0, 0] }),
    }).addTo(g);
    const position = follow(points);
    const duration = moving
      ? matchMedia("(prefers-reduced-motion:reduce)").matches
        ? 1
        : journey?.source === "rail" || journey?.source === "road"
          ? 3800
          : 2600
      : Math.max(5200, stop.note.length * 135);
    let last = performance.now(),
      frame = 0;
    function tick(now: number) {
      if (running) elapsed.current += Math.min(now - last, 120);
      last = now;
      const pct = Math.min(elapsed.current / duration, 1);
      if (progress.current) progress.current.value = pct;
      if (moving) marker.setLatLng(position(pct));
      if (!running) return;
      if (pct < 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      elapsed.current = 0;
      if (moving) {
        move(false);
        if (singleStep.current) play(false);
        singleStep.current = false;
      } else if (index === all.length - 1) {
        play(false);
        end(true);
      } else jump(index + 1, true);
    }
    if (!moving || journey) tick(last);
    else if (progress.current) progress.current.value = 0;
    return () => {
      cancelAnimationFrame(frame);
      g.remove();
    };
  }, [map, index, running, moving, journey, wide]);
  useEffect(() => {
    document
      .querySelector(".days [aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [day]);
  return (
    <main
      className="tour"
      style={
        {
          "--map-share": `${ratio}fr`,
          "--plan-share": `${100 - ratio}fr`,
        } as React.CSSProperties
      }
    >
      <div className="bar">
        <button onClick={back} aria-label="Home">
          <Home />
        </button>
        <h2>{t.title}</h2>
        <Guide trip={t} index={index} pause={() => play(false)} />
        <button
          className="bookBtn"
          onClick={() => {
            play(false);
            book.current?.showModal();
          }}
        >
          <BookOpen />
          Passport
        </button>
      </div>
      <dialog ref={book} aria-label="Passport">
        <div className="bar">
          <h2>Passport</h2>
          <button aria-label="Close passport" onClick={() => book.current?.close()}>
            <X />
          </button>
        </div>
        <div className="body">
          <b>
            {all.filter((s) => s.stamp).length} / {all.length} visited
          </b>
          <p>
            {all.every((s) => s.stamp)
              ? "Your passport is complete!"
              : "Stamp each stop. Select a stamp to return there."}
          </p>
          {t.days.map((d, k) => (
            <div key={k}>
              <b>
                Day {k + 1} · {date(t, k)}
              </b>
              <div className="stamps">
                {d.map((s, j) => (
                  <button
                    key={j}
                    className={s.stamp ? "visited" : ""}
                    onClick={() => {
                      jump(all.indexOf(s));
                      book.current?.close();
                    }}
                  >
                    <span>{s.stamp ? "Visited" : j + 1}</span>
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </dialog>
      <div className="days">
        {t.days.map((d, k) => (
          <button
            key={k}
            aria-pressed={day === k}
            onClick={() => jump(all.indexOf(d[0]))}
          >
            Day {k + 1}<small>{date(t, k)}</small>
          </button>
        ))}
      </div>
      <section>
        {view}
        <button
          className="overview"
          onClick={() => {
            play(false);
            setWide(!wide);
          }}
        >
          <Route />
          {wide ? "Current stop" : "Day route"}
        </button>
        {createPortal(
          <div
            className={
              "traveler" +
              (moving && journey ? " walking" : "") +
              (cheering && stop.stamp ? " cheering" : "")
            }
          >
            {cheering && stop.stamp && (
              <div className="starBurst" aria-hidden="true">
                {Array.from({ length: 10 }, (_, k) => (
                  <i key={k} />
                ))}
              </div>
            )}
            {!moving || !journey || travelMode === "도보" ? (
              <Family people={t.family} />
            ) : travelMode === "비행기" ? (
              <Plane />
            ) : travelMode === "기차" || travelMode === "지하철" ? (
              <svg
                viewBox="0 0 34 16"
                shapeRendering="crispEdges"
                aria-label={label[travelMode]}
                role="img"
              >
                <path
                  fill="#182541"
                  d="M1 3h2V1h24v2h3v3h2v3h2v5h-6v2h-5v-2H10v2H5v-2H1z"
                />
                <path fill="white" d="M3 4h1V2h22v2h3v3h2v3h1v3H3z" />
                <path
                  fill="#254363"
                  d="M4 4h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zm7 0h4v2h2v2h-6z"
                />
                <path
                  fill={travelMode === "기차" ? "#ff6128" : "#0b97ab"}
                  d="M3 9h28v2H3z"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 14" shapeRendering="crispEdges">
                <path
                  fill="#182541"
                  d="M1 4h2V1h14v2h2v3h3v2h2v4H0V6h1zM3 11h5v3H3zm13 0h5v3h-5z"
                />
                <path fill="#ff622a" d="M2 5h2V2h12v2h2v3h3v2h2v2H1V7h1z" />
                <path fill="#2b5170" d="M4 3h5v4H4zm7 0h4v2h2v2h-6z" />
                <path fill="#f9c032" d="M1 9h21v1H1z" />
              </svg>
            )}
          </div>,
          target,
        )}
      </section>
      <div className="splitBar">
        <button
          aria-label="Expand schedule"
          disabled={ratio === 25}
          onClick={() => adjust(ratio - 12)}
        >
          <ChevronUp />
          Schedule
        </button>
        <div
          role="separator"
          aria-label="Resize map and schedule"
          aria-orientation="horizontal"
          aria-valuemin={25}
          aria-valuemax={73}
          aria-valuenow={ratio}
          aria-valuetext={`Map ${ratio}%`}
          tabIndex={0}
          onKeyDown={(e) => {
            const value = (
              {
                ArrowUp: ratio - 5,
                ArrowDown: ratio + 5,
                Home: 25,
                End: 73,
                Enter: 48,
              } as Record<string, number>
            )[e.key];
            if (value !== undefined) {
              e.preventDefault();
              adjust(value);
            }
          }}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            const bar = e.currentTarget.parentElement!;
            drag.current = {
              y: e.clientY,
              start: ratio,
              height:
                bar.previousElementSibling!.clientHeight +
                bar.nextElementSibling!.clientHeight,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const p = drag.current;
            if (p && e.currentTarget.hasPointerCapture(e.pointerId))
              adjust(p.start + (100 * (e.clientY - p.y)) / p.height);
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onDoubleClick={() => adjust(48)}
        >
          <GripHorizontal />
        </div>
        <button
          aria-label="Expand map"
          disabled={ratio === 73}
          onClick={() => adjust(ratio + 12)}
        >
          Map
          <ChevronDown />
        </button>
      </div>
      <aside ref={panel}>
        <div className="player">
          <button
            disabled={!index}
            aria-label="Previous stop"
            onClick={() => jump(index - 1, true)}
          >
            <ChevronLeft />
          </button>
          <button
            className="primary grow"
            onClick={() => {
              setWide(false);
              if (ended) jump(0);
              play(!running);
            }}
          >
            {ended ? <RotateCcw /> : running ? <Pause /> : <Play />}
            {ended ? "Restart" : running ? "Pause" : "Play"}
          </button>
          <button
            disabled={index === all.length - 1}
            aria-label="Next stop"
            onClick={() => jump(index + 1, true)}
          >
            <ChevronRight />
          </button>
        </div>
        <progress ref={progress} max="1" aria-label="Playback progress" />
        <article key={index}>
          <b>
            {t.sample ? "Sample · " : ""}
            {stop.time} · {label[travelMode]}
            {moving
              ? journey
                ? " on the way"
                : " Finding route…"
              : ended
                ? " · Trip complete"
                : ""}
          </b>
          {journey?.source === "unavailable" && (
            <div className="routeSource">
              Route unavailable. Showing a straight line.
            </div>
          )}
          {journey?.source === "rail" && (
            <div className="routeSource">
              Rail estimate · dotted paths indicate transfers or access.
            </div>
          )}
          {journey?.source === "road" && (
            <div className="routeSource">
              Road estimate · OSRM / © OpenStreetMap contributors
            </div>
          )}
          <h2>{stop.name}</h2>
          <Weather
            pos={stop.pos}
            day={new Date(Date.parse(t.start) + day * 86_400_000)
              .toISOString()
              .slice(0, 10)}
            pause={() => play(false)}
          />
          <p>{stop.note}</p>
          <button
            className="stampBtn"
            aria-pressed={!!stop.stamp}
            disabled={moving}
            onClick={() => {
              play(false);
              const next = structuredClone(t);
              next.days[day][i].stamp = !stop.stamp;
              if (!stop.stamp) {
                setWide(false);
                map?.stop().panTo(stop.pos, { animate: false });
              }
              cheer(!stop.stamp);
              update(next);
            }}
          >
            <Stamp />
            {stop.stamp ? "Visited · Remove stamp" : "Stamp this stop"}
          </button>
        </article>
        <div className="stopHead">
          <span>Day {day + 1} schedule</span>
          <span>
            <Stamp size={16} />
            {places.filter((s) => s.stamp).length} / {places.length}
          </span>
        </div>
        <div className="stops">
          {places.map((s, j) => (
            <button
              key={j}
              onClick={() => jump(all.indexOf(s))}
              aria-pressed={j === i}
            >
              <strong>{j + 1}</strong>
              <time>{s.time}</time>
              <span>{s.name}</span>
              {s.stamp && <Stamp aria-label="Visited" />}
            </button>
          ))}
        </div>
      </aside>
    </main>
  );
}
