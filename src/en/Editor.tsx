import { useState } from "react";
import { ArrowUp, ArrowDown, Trash2, Plus, Check } from "lucide-react";
import {
  label, date,
  hair,
  wear,
  modes,
  schema,
  type Trip,
  type Person,
  type Stop,
} from "./trip";
import { Avatar } from "../Pixel";
import { Picker } from "./Map";

function Coord({
  pos,
  update,
}: {
  pos: Stop["pos"];
  update: (p: Stop["pos"]) => void;
}) {
  const [text, set] = useState(pos.map((n) => n.toFixed(5)).join(", "));
  const numbers = text.split(",").map((s) => (s.trim() ? Number(s) : NaN));
  return (
    <div className="line">
      <label className="grow">
        Latitude, longitude
        <input
          autoComplete="off"
          name="coordinates"
          value={text}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button
        disabled={
          numbers.length !== 2 ||
          !(Math.abs(numbers[0]) <= 85 && Math.abs(numbers[1]) <= 180)
        }
        onClick={() => update([numbers[0], numbers[1]])}
      >
        Apply
      </button>
    </div>
  );
}
export default function Editor({
  draft,
  family,
  save,
}: {
  draft: Trip;
  family: boolean;
  save: (t: Trip) => void;
}) {
  const [t, set] = useState(() => structuredClone(draft)),
    [day, D] = useState(0),
    [i, I] = useState(0),
    [member, M] = useState(0);
  const [closet, choose] = useState<"hair" | "wear">("hair");
  const d = t.days[day],
    s = d[i],
    p = t.family[member];
  function refresh() {
    set({ ...t });
  }
  function person(changes: Partial<Person>) {
    Object.assign(p, changes);
    refresh();
  }
  function stop(changes: Partial<Stop>) {
    Object.assign(s, changes);
    refresh();
  }
  function swap(j: number) {
    [d[i], d[j]] = [d[j], d[i]];
    I(j);
    refresh();
  }
  function commit() {
    const result = schema.safeParse({ ...t, sample: false });
    if (result.success) return save(result.data);
    const path = result.error.issues[0].path;
    if (path[0] === "days") {
      D(Number(path[1]));
      I(Number(path[2]));
      alert(
        `Check the name and time for stop ${Number(path[2]) + 1} on day ${Number(path[1]) + 1}.`,
      );
    } else if (family) {
      M(Number(path[1]));
      alert("Enter a traveler name.");
    } else alert("Check the trip title and departure date.");
  }
  return (
    <>
      <div className="body editor">
        {family ? (
          <>
            <div className="roster">
              {t.family.map((v, j) => (
                <button
                  key={j}
                  aria-pressed={member === j}
                  onClick={() => M(j)}
                >
                  <Avatar p={v} />
                  {v.name || "Traveler"}
                </button>
              ))}
              <button
                disabled={t.family.length >= 10}
                onClick={() => {
                  M(t.family.length);
                  t.family.push({
                    ...p,
                    name: "Traveler " + (t.family.length + 1),
                  });
                  refresh();
                }}
              >
                <Plus />
                Add
              </button>
            </div>
            <div className="portrait">
              <Avatar p={p} />
            </div>
            <label>
              Name
              <input
                autoComplete="off"
                name="person"
                value={p.name}
                maxLength={12}
                onChange={(e) => person({ name: e.target.value })}
              />
            </label>
            <div className="split">
              <label>
                Gender
                <select
                  autoComplete="off"
                  name="gender"
                  value={p.sex}
                  onChange={(e) =>
                    person({ sex: e.target.value as Person["sex"] })
                  }
                >
                  <option value="남성">Male</option>
                  <option value="여성">Female</option>
                </select>
              </label>
              <label>
                Size
                <select
                  autoComplete="off"
                  name="size"
                  value={p.kid ? "Child" : "Adult"}
                  onChange={(e) => person({ kid: e.target.value === "Child" })}
                >
                  <option>Adult</option>
                  <option>Child</option>
                </select>
              </label>
            </div>
            <div className="wardrobe">
              <button
                aria-pressed={closet === "hair"}
                onClick={() => choose("hair")}
              >
                Hair
              </button>
              <button
                aria-pressed={closet === "wear"}
                onClick={() => choose("wear")}
              >
                Outfits
              </button>
            </div>
            <div className="looks">
              {(closet === "hair" ? hair : wear).map((value) => {
                const look = { ...p, [closet]: value };
                return (
                  <button
                    key={value}
                    aria-label={label[value]}
                    aria-pressed={p[closet] === value}
                    onClick={() => person(look)}
                  >
                    <Avatar p={look} />
                    {label[value]}
                  </button>
                );
              })}
            </div>
            <label className="tint">
              Hair color
              <input
                type="color"
                value={p.tint || (p.sex === "여성" ? "#79412e" : "#473135")}
                onChange={(e) => person({ tint: e.target.value })}
              />
            </label>
            <b>Outfit color</b>
            <div className="colors">
              {[
                "#ff6265",
                "#ff8029",
                "#ffb51c",
                "#59c887",
                "#3284ef",
                "#ad78ee",
                "#fc8ccb",
                "#ffffff",
                "#263048",
              ].map((c, j) => (
                <button
                  key={c}
                  aria-pressed={c === p.color}
                  aria-label={
                    [
                      "Red",
                      "Orange",
                      "Yellow",
                      "Green",
                      "Blue",
                      "Purple",
                      "Pink",
                      "White",
                      "Navy",
                    ][j]
                  }
                  style={{ background: c }}
                  onClick={() => person({ color: c })}
                >
                  {p.color === c && <Check />}
                </button>
              ))}
              <input
                autoComplete="off"
                name="color"
                type="color"
                aria-label="Custom color"
                value={p.color}
                onChange={(e) => person({ color: e.target.value })}
              />
            </div>
            <button
              disabled={t.family.length === 1}
              onClick={() => {
                t.family.splice(member, 1);
                M(0);
                refresh();
              }}
            >
              <Trash2 />
              Remove selected traveler
            </button>
          </>
        ) : (
          <>
            <label>
              Trip title
              <input
                autoComplete="off"
                name="title"
                value={t.title}
                maxLength={40}
                onChange={(e) => set({ ...t, title: e.target.value })}
              />
            </label>
            <label>
              Departure date
              <input
                autoComplete="off"
                name="start"
                type="date"
                value={t.start}
                onChange={(e) => set({ ...t, start: e.target.value })}
              />
            </label>
            <div className="line">
              <label className="grow">
                Day
                <select
                  autoComplete="off"
                  name="day"
                  value={day}
                  onChange={(e) => {
                    D(+e.target.value);
                    I(0);
                  }}
                >
                  {t.days.map((_, j) => (
                    <option key={j} value={j}>
                      Day {j + 1} {t.start && date(t, j)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                disabled={t.days.length >= 60}
                onClick={() => {
                  D(t.days.length);
                  I(0);
                  t.days.push([
                    {
                      ...s,
                      stamp: false,
                      name: "New stop",
                      time: "09:00",
                      note: "",
                    },
                  ]);
                  refresh();
                }}
              >
                <Plus />
                Day
              </button>
              <button
                aria-label="Delete day"
                disabled={t.days.length === 1}
                onClick={() => {
                  if (confirm(`Delete all stops on day ${day + 1}?`)) {
                    t.days.splice(day, 1);
                    D(Math.max(day - 1, 0));
                    I(0);
                    refresh();
                  }
                }}
              >
                <Trash2 />
              </button>
            </div>
            <div className="stops">
              {d.map((v, j) => (
                <button key={j} onClick={() => I(j)} aria-pressed={j === i}>
                  <strong>{j + 1}</strong>
                  {v.time}　{v.name || "Enter a name"}
                </button>
              ))}
            </div>
            <div className="line">
              <button
                className="grow"
                disabled={d.length >= 50}
                onClick={() => {
                  I(d.length);
                  d.push({ ...s, stamp: false, name: "New stop", note: "" });
                  refresh();
                }}
              >
                <Plus />
                Add stop
              </button>
              <button
                aria-label="Move up"
                disabled={!i}
                onClick={() => swap(i - 1)}
              >
                <ArrowUp />
              </button>
              <button
                aria-label="Move down"
                disabled={i === d.length - 1}
                onClick={() => swap(i + 1)}
              >
                <ArrowDown />
              </button>
              <button
                disabled={d.length === 1}
                aria-label="Delete stop"
                onClick={() => {
                  d.splice(i, 1);
                  I(Math.max(0, i - 1));
                  refresh();
                }}
              >
                <Trash2 />
              </button>
            </div>
            <label>
              Name of stop {i + 1}
              <input
                autoComplete="off"
                name="place"
                value={s.name}
                maxLength={60}
                onChange={(e) => stop({ name: e.target.value })}
              />
            </label>
            <div className="split">
              <label>
                Arrival time
                <input
                  autoComplete="off"
                  name="time"
                  type="time"
                  value={s.time}
                  onChange={(e) => stop({ time: e.target.value })}
                />
              </label>
              <label>
                Travel mode
                <select
                  autoComplete="off"
                  name="transport"
                  value={s.mode}
                  onChange={(e) =>
                    stop({ mode: e.target.value as Stop["mode"] })
                  }
                >
                  {modes.map((m) => (
                    <option key={m} value={m}>{label[m]}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Stop notes
              <textarea
                autoComplete="off"
                name="description"
                rows={3}
                maxLength={1500}
                value={s.note}
                onChange={(e) => stop({ note: e.target.value })}
              />
            </label>
            <p>
              Tap the map or paste coordinates and select Apply.
              Changing the name does not move the pin.
            </p>
            <Picker pos={s.pos} onChange={(pos) => stop({ pos })} />
            <Coord
              key={s.pos.join()}
              pos={s.pos}
              update={(pos) => stop({ pos })}
            />
          </>
        )}
      </div>
      <footer>
        <button className="primary" onClick={commit}>
          <Check />
          Save
        </button>
      </footer>
    </>
  );
}
