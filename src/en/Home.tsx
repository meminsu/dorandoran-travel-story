import Dest,{localized,en} from "../Dest";
import Guide from "./Guide";
import { useState, useRef, lazy, Suspense } from "react";
import {
  CalendarDays,
  MapPin,
  UsersRound,
  Pencil,
  FolderOpen,
  Play,
  BookOpen,
  X,
  Copy,
  Download,
  Upload,
  Trash2,
  Check,
} from "lucide-react";
import { sample, date, schema, type Trip } from "./trip";
import { Family, Plane } from "../Pixel";
const Editor = lazy(() => import("./Editor"));
const Tour = lazy(() => import("./Tour"));

const key = "pixel-family-v1";
function load(): Trip[] {
  try {
    const list = schema
      .array()
      .min(1)
      .parse(JSON.parse(localStorage.getItem(key) || "null"));
    return list.map(localized).map((trip) =>
      trip.sample && trip.title === "나고야 가족여행" ? sample : trip,
    );
  } catch {
    return [sample];
  }
}
export default function Home() {
  const [list, setList] = useState(load),
    [page, open] = useState(""),
    [draft, set] = useState(list[0]),
    [copy, duplicate] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const t = list[0],
    n = t.days.length;
  function close() {
    dialog.current?.close();
    open("");
  }
  function save(items: Trip[], stay = false) {
    try {
      localStorage.setItem(key, JSON.stringify(items));
      setList(items);
      if (!stay) close();
    } catch {
      alert(
        "Storage is full. Export your trips, then free up some space.",
      );
    }
  }
  function show(name: string, clone = false) {
    duplicate(clone);
    set(
      clone
        ? {
            ...t,
            days: t.days.map((day) => day.map((s) => ({ ...s, stamp: false }))),
            title: t.title.slice(0, 35) + " copy",
          }
        : t,
    );
    open(name);
    dialog.current?.showModal();
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(t, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = t.title + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  if (page === "tour" || page === "book")
    return (
      <Suspense fallback={<p role="status">Preparing your map…</p>}>
        <Tour
          t={t}
          back={close}
          startBook={page === "book"}
          update={(trip) => save([trip, ...list.slice(1)], true)}
        />
      </Suspense>
    );
  return (
    <main className="scene">
      <header>
        <div className="brand">
          <svg width="38" viewBox="0 0 20 20" shapeRendering="crispEdges">
            <path
              fill="currentColor"
              d="M7 1h6v4h5v1h1v11h-2v2h-3v-2H6v2H3v-2H1V6h1V5h5z"
            />
            <path fill="#ffc337" d="M2 7h1V6h14v1h1v9H2z" />
            <path fill="#f67b22" d="M2 13h16v3H2z" />
            <path fill="currentColor" d="M5 6h1v10H5zm9 0h1v10h-1z" />
            <path fill="white" d="M8 2h4v3H8zM3 7h2v1H3zm5 2h4v3H8z" />
          </svg>
          DoranDoran Story
        </div>
        <nav>
          <button onClick={() => show("My trips")}>
            <FolderOpen />My trips
          </button>
          <button onClick={() => show("Family")}>
            <UsersRound />
            Family
          </button>
          <button onClick={() => show("Edit trip")}>
            <Pencil />
            Edit trip
          </button>
        </nav>
      </header>
      <div className="intro">
        <Dest list={list} save={save}/><div className="flight" aria-hidden="true">
          <svg viewBox="0 0 240 62">
            <path
              d="M3 52 Q46 54 77 27 C130 -22 139 68 89 40 Q62 15 188 30"
              fill="none"
              stroke="white"
              strokeWidth="4"
              strokeDasharray="9 6"
            />
          </svg>
          <Plane />
        </div>
        <div className="dates">
          <CalendarDays />
          {date(t, 0, true)}
          {n > 1 && ` – ${date(t, n - 1)}`}
        </div>
        <h1
          style={{
            fontSize:
              t.title.length > 22
                ? "0.54em"
                : t.title.length > 16
                  ? "0.75em"
                  : undefined,
          }}
        >
          {t.title}
        </h1>
        <div className="stats">
          <span>{n === 1 ? "Day trip" : `${n} days`}</span>
          <span>
            <MapPin />
            {t.days.flat().length} {t.days.flat().length === 1 ? "stop" : "stops"}
          </span>
          <span>
            <UsersRound />
            {t.family.length} {t.family.length === 1 ? "traveler" : "travelers"}
          </span>
        </div>
        <button className="start" onClick={() => open("tour")}>
          <Play fill="white" />
          Start trip
        </button>
        <div className="guideLinks"><button className="shelf" onClick={() => open("book")}>
          <BookOpen />
          Passport · Stamps {t.days.flat().filter((s) => s.stamp).length}/
          {t.days.flat().length}
        </button>
<Guide trip={t}/></div></div>
      <div className="party">
        <Family people={t.family} />
      </div>
      <dialog ref={dialog} onCancel={close} aria-label={page}>
        <div className="bar">
          <h2>{copy ? "Copy trip" : page}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {page === "My trips" ? (
          <div className="body library">
            <p>
              Trips are saved in this browser. Export a file to open your trip on another device.
            </p>
            {list.map((item, i) => (
              <div className="line" key={i}>
                <button
                  className="grow"
                  aria-pressed={!i}
                  onClick={() =>
                    save([item, ...list.filter((_, j) => j !== i)])
                  }
                >
                  {!i && <Check />}
                  {item.title} {item.sample && " (sample)"}
                  <small>{item.start}</small>
                </button>
                {list.length > 1 && (
                  <button
                    aria-label="Delete trip"
                    onClick={() => {
                      if (confirm(`Delete “${item.title}”?`))
                        save(list.filter((_, j) => j !== i));
                    }}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
            ))}
            <button className="primary" onClick={() => show("Edit trip", true)}>
              <Copy />
              Copy current trip
            </button>
            <div className="line">
              <button onClick={download}>
                <Download />
                Export file
              </button>
              <button onClick={() => input.current?.click()}>
                <Upload />
                Import file
              </button>
            </div>
            <input
              hidden
              type="file"
              accept=".json"
              ref={input}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  if (file.size > 20e6) throw Error();
                  save([localized(schema.parse(JSON.parse(await file.text()))), ...list]);
                } catch {
                  alert(
                    "Choose a trip file exported from DoranDoran Travel Story.",
                  );
                }
              }}
            />
          </div>
        ) : (
          page && (
            <Editor
              draft={draft}
              family={page === "Family"}
              save={(item) => save([item, ...list.slice(copy ? 0 : 1)])}
            />
          )
        )}
      </dialog>
    </main>
  );
}
