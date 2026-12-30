import { useEffect, useRef, useState, lazy, Suspense } from "react";
import { createPortal } from "react-dom";
import { Compass, X, Navigation } from "lucide-react";
import type { Trip } from "./trip";
const Local = lazy(() => import("./Local"));
export default function Guide({
  trip,
  index = 0,
  pause,
}: {
  trip: Trip;
  index?: number;
  pause?: () => void;
}) {
  const [active, set] = useState<number | null>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const stops = trip.days.flatMap((list, d) =>
    list.map((stop) => ({ stop, d })),
  );
  const { stop, d } = stops[active ?? index];
  const date = new Date(Date.parse(trip.start) + d * 86400000)
    .toISOString()
    .slice(0, 10);
  useEffect(() => {
    if (active !== null && !dialog.current?.open) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    }
  }, [active]);
  return (
    <>
      <button
        className={pause ? "bookBtn" : "shelf"}
        onClick={() => {
          pause?.();
          set(index);
        }}
      >
        <Compass />
        Guide
      </button>
      {createPortal(
        <dialog
          className="guide"
          ref={dialog}
          aria-label="Guide"
          onClose={() => set(null)}
        >
          <div className="bar">
            <h2>
              <Compass />
              Guide
            </h2>
            <button
              aria-label="Close guide"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          {active !== null && (
            <div className="guideBody">
              <div className="guidePlace">
                <select
                  aria-label="Destination"
                  value={active}
                  onChange={(e) => set(Number(e.target.value))}
                >
                  {stops.map(({ stop: s, d }, i) => (
                    <option key={i} value={i}>
                      Day {d + 1} · {s.name}
                    </option>
                  ))}
                </select>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${stop.pos.join(",")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Navigation size={16} />
                  Directions
                </a>
              </div>
              <p className="visit">
                Visit {date} {stop.time} · {stop.note}
              </p>
              <Suspense fallback="Preparing guide…">
                <Local date={date} pos={stop.pos} />
              </Suspense>
            </div>
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}
