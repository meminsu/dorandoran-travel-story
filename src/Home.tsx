import Dest,{localized,en} from "./Dest";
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
import { Family, Plane } from "./Pixel";
import Guide from './Guide';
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
const English=lazy(()=>import("./en/Home")); export default function Home(){return en?<Suspense fallback="Loading…"><English/></Suspense>:<Korean/>} function Korean() {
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
        "저장 공간이 부족해요. 여행 파일을 내보낸 뒤 공간을 확보해 주세요.",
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
            title: t.title.slice(0, 35) + " 복사본",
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
      <Suspense fallback={<p role="status">여행 지도를 준비하고 있어요…</p>}>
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
          도란도란 스토리
        </div>
        <nav>
          <button onClick={() => show("내 여행")}>
            <FolderOpen />내 여행
          </button>
          <button onClick={() => show("가족 꾸미기")}>
            <UsersRound />
            가족 꾸미기
          </button>
          <button onClick={() => show("일정 편집")}>
            <Pencil />
            일정 편집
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
              t.title.length > 16
                ? "0.54em"
                : t.title.length > 9
                  ? "0.75em"
                  : undefined,
          }}
        >
          {t.title}
        </h1>
        <div className="stats">
          <span>{n === 1 ? "당일치기" : `${n - 1}박 ${n}일`}</span>
          <span>
            <MapPin />
            {t.days.flat().length}개 장소
          </span>
          <span>
            <UsersRound />
            {t.family.length}명
          </span>
        </div>
        <button className="start" onClick={() => open("tour")}>
          <Play fill="white" />
          여행 시작
        </button>
        <div className="guideLinks"><button className="shelf" onClick={() => open("book")}>
          <BookOpen />
          여행 수첩 · 도장 {t.days.flat().filter((s) => s.stamp).length}/
          {t.days.flat().length}
        </button>
        <Guide trip={t}/></div>
      </div>
      <div className="party">
        <Family people={t.family} />
      </div>
      <dialog ref={dialog} onCancel={close} aria-label={page}>
        <div className="bar">
          <h2>{copy ? "여행 복사" : page}</h2>
          <button aria-label="닫기" onClick={close}>
            <X />
          </button>
        </div>
        {page === "내 여행" ? (
          <div className="body library">
            <p>
              이 브라우저에 저장된 여행이에요. 다른 기기에서는 여행 파일을
              불러와 주세요.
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
                  {item.title} {item.sample && " (예시)"}
                  <small>{item.start}</small>
                </button>
                {list.length > 1 && (
                  <button
                    aria-label="여행 삭제"
                    onClick={() => {
                      if (confirm(`${item.title} 여행을 삭제할까요?`))
                        save(list.filter((_, j) => j !== i));
                    }}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
            ))}
            <button className="primary" onClick={() => show("일정 편집", true)}>
              <Copy />
              현재 여행 복사
            </button>
            <div className="line">
              <button onClick={download}>
                <Download />
                파일 내보내기
              </button>
              <button onClick={() => input.current?.click()}>
                <Upload />
                파일 불러오기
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
                    "도란도란 스토리에서 내보낸 여행 파일을 선택해 주세요.",
                  );
                }
              }}
            />
          </div>
        ) : (
          page && (
            <Editor
              draft={draft}
              family={page === "가족 꾸미기"}
              save={(item) => save([item, ...list.slice(copy ? 0 : 1)])}
            />
          )
        )}
      </dialog>
    </main>
  );
}
