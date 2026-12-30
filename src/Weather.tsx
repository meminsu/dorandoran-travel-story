import { useEffect, useState } from "react";
import { CloudSun, Shirt, ExternalLink } from "lucide-react";

type Report = {
  low: number;
  high: number;
  sky: string;
  source: string;
  link?: string;
};
const cache = new Map<
  string,
  { until: number; value: Promise<Report | null> }
>();

export function outfit(high: number) {
  if (high >= 28) return "시원한 반팔·반바지에 얇은 셔츠를 챙기세요.";
  if (high >= 23) return "반팔과 면바지에 저녁용 가디건을 챙기세요.";
  if (high >= 17) return "긴팔 티에 가벼운 재킷을 걸치세요.";
  if (high >= 10) return "니트에 바람막이나 경량 패딩을 입으세요.";
  if (high >= 5) return "두꺼운 니트에 숏패딩과 목도리를 챙기세요.";
  return "보온 내의에 두꺼운 다운과 장갑을 챙기세요.";
}
export function condition(code: number) {
  if (code === 0) return "맑음";
  if (code <= 2) return "구름 조금";
  if (code === 3) return "흐림";
  if (code === 45 || code === 48) return "안개";
  if (code >= 95) return "뇌우";
  if (code >= 85 || (code >= 71 && code <= 77)) return "눈";
  if (code >= 80) return "소나기";
  if ([56, 57, 66, 67].includes(code)) return "어는 비";
  if (code >= 61) return "비";
  return "이슬비";
}
async function load(
  lat: string,
  lng: string,
  day: string,
): Promise<Report | null> {
  const r = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=16`,
    { signal: AbortSignal.timeout(7500) },
  );
  if (!r.ok) throw Error();
  const { daily } = await r.json(),
    i = daily.time.indexOf(day);
  if (i === -1) return null;
  const low = daily.temperature_2m_min[i],
    high = daily.temperature_2m_max[i],
    code = daily.weather_code[i];
  if (![low, high, code].every(Number.isFinite)) return null;
  return { low, high, sky: condition(code), source: "Open-Meteo" };
}
export default function Weather({
  pos,
  day,
  pause,
}: {
  pos: [number, number];
  day: string;
  pause: () => void;
}) {
  const [lat, lng] = pos.map((v) => v.toFixed(3)),
    key = [lat, lng, day].join(":");
  const [result, set] = useState<Report | string>("날씨를 불러오고 있어요…"),
    [retry, again] = useState(0);
  useEffect(() => {
    let active = true;
    const now = Date.now(),
      diff = (Date.parse(day) - now) / 86_400_000;
    if (diff > 16 || diff < -2) {
      set(
        diff > 16
          ? "출발이 가까워지면 예보가 표시돼요."
          : "지난 날짜의 예보는 제공되지 않아요.",
      );
      return;
    }
    let entry = cache.get(key);
    if (!entry || entry.until < now) {
      entry = { until: now + 30 * 60_000, value: load(lat, lng, day) };
      cache.set(key, entry);
    }
    set("날씨를 불러오고 있어요…");
    entry.value
      .then((f) => {
        if (active) set(f ?? "이 날짜에는 아직 예보가 없어요.");
      })
      .catch(() => {
        cache.delete(key);
        if (active) set("날씨를 불러오지 못했어요.");
      });
    return () => {
      active = false;
    };
  }, [key, lat, lng, day, retry]);
  const f = typeof result === "string" ? null : result;
  const href =
    f?.link && /^https:\/\/(?:www\.)?accuweather\.com\//i.test(f.link)
      ? f.link
      : `https://open-meteo.com/en/docs?latitude=${lat}&longitude=${lng}`;
  return (
    <div className="weather" aria-live="polite">
      {f ? (
        <>
          <div>
            <CloudSun />
            <strong>{f.sky}</strong>
            <span>최저 {Math.round(f.low)}℃</span>
            <span>최고 {Math.round(f.high)}℃</span>
          </div>
          <div title="낮 최고기온 기준">
            <Shirt />
            {outfit(Math.round(f.high))}
          </div>
        </>
      ) : (
        <div>
          {String(result)}
          {String(result).includes("못했") && (
            <button onClick={() => again(retry + 1)}>재시도</button>
          )}
        </div>
      )}
      <div className="source">
        {f && <span>최고기온 기준</span>}
        <a href={href} onClick={pause} target="_blank" rel="noreferrer">
          {href.includes('open-meteo.com') ? 'Open-Meteo' : 'AccuWeather 예보'}
          <ExternalLink />
        </a>
      </div>
    </div>
  );
}
