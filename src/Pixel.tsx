import type { Person } from "./trip";
import { parts } from "./kenney";
function Layer({
  name,
  color,
  transform,
}: {
  name: string;
  color: string;
  transform: string;
}) {
  const paths = parts[name];
  return (
    <g transform={transform}>
      {paths.map((d, i) => (
        <g key={d}>
          <path d={d} fill={color} />
          <path
            d={d}
            fill={i < paths.length / 2 ? "#1c1227" : "white"}
            opacity={Math.abs(i / Math.max(paths.length - 1, 1) - 0.5) * 0.8}
          />
        </g>
      ))}
    </g>
  );
}
export function Family({ people }: { people: Person[] }) {
  return (
    <div
      className="family"
      style={{ fontSize: `min(1em,${90 / people.length}vw)` }}
    >
      {people.map((p, i) => (
        <Avatar key={i} p={p} />
      ))}
    </div>
  );
}
export function Avatar({ p }: { p: Person }) {
  const female = p.sex === "여성",
    long = p.hair === "긴 머리",
    tails = p.hair === "양갈래",
    hat = p.hair === "모자";
  const ink = "#241c2a",
    brown = p.tint || (female ? "#79412e" : "#473135"),
    skin = "#ffcd97";
  return (
    <svg
      className={p.kid ? "kid" : ""}
      role="img"
      aria-label={p.name}
      viewBox="0 0 20 25"
      shapeRendering="crispEdges"
      fill={ink}
    >
      {long && <path d="M3 8h14v7h1v4H2v-4h1z" />}
      {tails && (
        <>
          <path d="M2 5h16v2h2v7h-2v2h-3V9H5v7H2v-2H0V7h2z" />
          <path fill={brown} d="M1 8h2v5H1zm16 0h2v5h-2z" />
          <path fill={p.color} d="M2 5h3v3H2zm13 0h3v3h-3z" />
        </>
      )}
      <path d="M5 14h10v2h2v2h1v4h-3v3h-5v-3H9v3H5v-3H2v-4h1v-2h2z" />
      <path fill="#475077" d="M6 20h8v3h-3v-1H9v1H6z" />
      <path fill={p.color} d="M6 15h8v2h2v2h-2v1H6v-1H4v-2h2z" />
      <path fill={skin} d="M3 19h2v2H3zm12 0h2v2h-2zM8 15h4v1H8z" />
      {parts[p.wear] ? (
        <Layer
          name={p.wear}
          transform="translate(2 10) scale(.93 .84)"
          color={p.color}
        />
      ) : p.wear === "목도리 코트" ? (
        <>
          <path fill={p.color} d="M5 16h10v6H5z" />
          <path fill="#ffca46" d="M5 15h10v2H8v4H6v-4H5z" />
          <path d="M10 18h1v1h-1zm0 2h1v1h-1z" />
        </>
      ) : p.wear === "후드티" ? (
        <>
          <path fill="white" d="M7 15h1v3H7zm5 0h1v3h-1z" />
          <path opacity=".35" d="M7 19h6v2H7z" />
        </>
      ) : p.wear === "멜빵바지" ? (
        <path fill="#335895" d="M6 15h2v3h4v-3h2v6H6z" />
      ) : p.wear === "원피스" ? (
        <>
          <path fill={p.color} d="M6 18h8v2h1v2H5v-2h1z" />
          <path fill="white" d="M7 15h2v2H7zm4 0h2v2h-2zM5 21h10v1H5z" />
        </>
      ) : p.wear === "줄무늬" ? (
        <path fill="white" d="M6 17h8v1H6zm0 2h8v1H6z" />
      ) : (
        <path fill="white" d="M11 17h2v2h-2z" />
      )}
      <path d="M6 1h8v1h2v2h1v2h1v6h-2v2h-2v1H6v-1H4v-2H2V6h1V4h1V2h2z" />
      <path fill={brown} d="M6 2h8v1h2v2h1v4H3V5h1V3h2z" />
      <path fill="#fff" opacity=".25" d="M5 4h2v1H5zm3-1h3v1H8z" />
      <path fill={skin} d="M5 7h10v3h2v1h-2v2h-2v1H7v-1H5v-2H3v-1h2z" />
      <path
        fill={brown}
        d={
          long || tails
            ? "M4 6h12v3h-2V8h-2V6h-1v2H8V7H7v2H4z"
            : "M4 6h3v2H5v2H4zm4 0h8v3h-2V7H9v1H8z"
        }
      />
      <path d="M6 9h2v2H6zm6 0h2v2h-2z" />
      <path fill="#f47c65" d="M5 11h2v1H5zm8 0h2v1h-2zM9 12h2v1H9z" />
      {parts[p.hair] && (
        <Layer
          name={p.hair}
          color={brown}
          transform="translate(-2 1) scale(1.38 1.22)"
        />
      )}
      {p.hair === "비니" && (
        <>
          <path d="M2 8V4h2V2h3V0h6v2h3v2h2v4z" />
          <path fill={p.color} d="M3 7V4h2V3h3V1h4v2h3v1h2v3z" />
          <path fill="#fff" d="M3 6h14v1H3z" />
        </>
      )}
      {p.hair === "밀짚모자" && (
        <>
          <path d="M0 6h4V2h2V1h8v1h2v4h4v2H0z" />
          <path fill="#ffcf66" d="M1 6h4V3h2V2h6v1h2v3h4v1H1z" />
          <path fill={p.color} d="M5 4h10v2H5z" />
        </>
      )}
      {p.hair === "똥머리" && (
        <>
          <path d="M10 0h7v1h2v4h-2v1h-7z" />
          <path fill={brown} d="M11 1h6v1h1v2h-2v1h-5z" />
          <path fill={p.color} d="M11 2h2v2h2v2h-2V4h-2z" />
        </>
      )}
      {p.hair === "곱슬머리" && (
        <>
          <path d="M1 8V3h2V1h4V0h6v1h4v2h2v6h-3V7H4v2H1z" />
          <path
            fill={brown}
            d="M2 8V4h2V2h4V1h4v1h4v2h2v4h-3V6h-2v2h-3V6H8v2H5V6H4v2z"
          />
        </>
      )}
      {hat && (
        <>
          <path d="M3 7V3h2V1h3V0h5v1h2v1h2v3h2v2z" />
          <path fill={p.color} d="M4 6V3h2V2h2V1h5v1h2v1h1v2h2v1z" />
          <path fill="white" d="M11 2h2v2h-2z" />
        </>
      )}
    </svg>
  );
}
export function Plane() {
  return (
    <svg viewBox="0 0 34 20" shapeRendering="crispEdges">
      <path
        fill="#1c2945"
        d="M0 4h5v2h2v2h6V6h-2V4H9V1h6v2h3v2h3v2h7v1h3v2h2v3h-2v1H20v2h-3v2h-3v1H8v-2h2v-2h2v-1H6v-1H3v-2H1z"
      />
      <path
        fill="white"
        d="M2 6h2v1h2v2h10V6h-3V4h-2V2h3v2h3v2h3v2h7v1h3v2h2v1h-2v1H19v2h-3v2h-3v1h-3v-1h2v-2h2v-2H6v-1H4v-2H2z"
      />
      <path fill="#f5582d" d="M1 5h3v2h2v2H2zM5 11h10v1H5zm15 0h11v1H20z" />
      <path
        fill="#23436a"
        d="M26 9h4v2h-4zM22 9h2v1h-2zm-4 0h2v1h-2zm-4 0h2v1h-2zm-4 0h2v1h-2z"
      />
    </svg>
  );
}
