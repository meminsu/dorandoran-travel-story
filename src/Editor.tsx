import { useState } from "react";
import { ArrowUp, ArrowDown, Trash2, Plus, Check } from "lucide-react";
import {
  date,
  hair,
  wear,
  modes,
  schema,
  type Trip,
  type Person,
  type Stop,
} from "./trip";
import { Avatar } from "./Pixel";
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
        위도, 경도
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
        좌표 적용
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
        `${Number(path[1]) + 1}일차 ${Number(path[2]) + 1}번째 장소 이름과 시각을 확인해 주세요.`,
      );
    } else if (family) {
      M(Number(path[1]));
      alert("가족 이름을 입력해 주세요.");
    } else alert("여행 제목과 출발일을 확인해 주세요.");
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
                  {v.name || "새 가족"}
                </button>
              ))}
              <button
                disabled={t.family.length >= 10}
                onClick={() => {
                  M(t.family.length);
                  t.family.push({
                    ...p,
                    name: "가족 " + (t.family.length + 1),
                  });
                  refresh();
                }}
              >
                <Plus />
                추가
              </button>
            </div>
            <div className="portrait">
              <Avatar p={p} />
            </div>
            <label>
              이름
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
                성별
                <select
                  autoComplete="off"
                  name="gender"
                  value={p.sex}
                  onChange={(e) =>
                    person({ sex: e.target.value as Person["sex"] })
                  }
                >
                  <option>남성</option>
                  <option>여성</option>
                </select>
              </label>
              <label>
                크기
                <select
                  autoComplete="off"
                  name="size"
                  value={p.kid ? "어린이" : "어른"}
                  onChange={(e) => person({ kid: e.target.value === "어린이" })}
                >
                  <option>어른</option>
                  <option>어린이</option>
                </select>
              </label>
            </div>
            <div className="wardrobe">
              <button
                aria-pressed={closet === "hair"}
                onClick={() => choose("hair")}
              >
                머리 모양
              </button>
              <button
                aria-pressed={closet === "wear"}
                onClick={() => choose("wear")}
              >
                복장
              </button>
            </div>
            <div className="looks">
              {(closet === "hair" ? hair : wear).map((value) => {
                const look = { ...p, [closet]: value };
                return (
                  <button
                    key={value}
                    aria-label={value}
                    aria-pressed={p[closet] === value}
                    onClick={() => person(look)}
                  >
                    <Avatar p={look} />
                    {value}
                  </button>
                );
              })}
            </div>
            <label className="tint">
              머리 색상
              <input
                type="color"
                value={p.tint || (p.sex === "여성" ? "#79412e" : "#473135")}
                onChange={(e) => person({ tint: e.target.value })}
              />
            </label>
            <b>옷 색상</b>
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
                      "빨강",
                      "주황",
                      "노랑",
                      "초록",
                      "파랑",
                      "보라",
                      "분홍",
                      "흰색",
                      "남색",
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
                aria-label="직접 색상 선택"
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
              선택한 가족 삭제
            </button>
          </>
        ) : (
          <>
            <label>
              여행 제목
              <input
                autoComplete="off"
                name="title"
                value={t.title}
                maxLength={40}
                onChange={(e) => set({ ...t, title: e.target.value })}
              />
            </label>
            <label>
              출발일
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
                날짜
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
                      {j + 1}일차 {t.start && date(t, j)}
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
                      name: "새 장소",
                      time: "09:00",
                      note: "",
                    },
                  ]);
                  refresh();
                }}
              >
                <Plus />
                하루
              </button>
              <button
                aria-label="날짜 삭제"
                disabled={t.days.length === 1}
                onClick={() => {
                  if (confirm(`${day + 1}일차 일정을 모두 삭제할까요?`)) {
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
                  {v.time}　{v.name || "이름을 입력해 주세요"}
                </button>
              ))}
            </div>
            <div className="line">
              <button
                className="grow"
                disabled={d.length >= 50}
                onClick={() => {
                  I(d.length);
                  d.push({ ...s, stamp: false, name: "새 장소", note: "" });
                  refresh();
                }}
              >
                <Plus />
                장소 추가
              </button>
              <button
                aria-label="위로 이동"
                disabled={!i}
                onClick={() => swap(i - 1)}
              >
                <ArrowUp />
              </button>
              <button
                aria-label="아래로 이동"
                disabled={i === d.length - 1}
                onClick={() => swap(i + 1)}
              >
                <ArrowDown />
              </button>
              <button
                disabled={d.length === 1}
                aria-label="장소 삭제"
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
              {i + 1}번째 장소 이름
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
                도착 시각
                <input
                  autoComplete="off"
                  name="time"
                  type="time"
                  value={s.time}
                  onChange={(e) => stop({ time: e.target.value })}
                />
              </label>
              <label>
                이동수단
                <select
                  autoComplete="off"
                  name="transport"
                  value={s.mode}
                  onChange={(e) =>
                    stop({ mode: e.target.value as Stop["mode"] })
                  }
                >
                  {modes.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
            </div>
            {s.mode === "자동차" && (
              <p>
                이전 장소에서 이곳까지의 도로를 찾기 위해 두 위치를 OSRM에
                보내요.
              </p>
            )}
            {(s.mode === "기차" || s.mode === "지하철") && (
              <p>
                가까운 역과 선로를 이어 예상 경로를 표시해요. 실제 운행 시간이나
                환승 안내와는 다를 수 있어요.
              </p>
            )}
            <label>
              장소 설명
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
              지도를 눌러 위치를 지정하거나 좌표를 붙여 넣어 적용해 주세요.
              이름만 바꾸면 위치는 그대로예요.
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
          저장
        </button>
      </footer>
    </>
  );
}
