import { useEffect, useState } from "react";
import { CloudSun, Shirt, ExternalLink } from "lucide-react";

type Report = {
  low: number;
  high: number;
  sky: string;
  source: string;
  link?: string;
};
const japan = "https://www.accuweather.com/en/jp/japan-weather";
const cache = new Map<
  string,
  { until: number; value: Promise<Report | null> }
>();

export function outfit(high: number) {
  if (high >= 28) return "Wear shorts and a tee. Pack a light layer.";
  if (high >= 23) return "Pack a tee, cotton pants and a cardigan.";
  if (high >= 17) return "Wear long sleeves and a light jacket.";
  if (high >= 10) return "Layer a sweater under a windbreaker.";
  if (high >= 5) return "Wear a warm sweater, puffer and scarf.";
  return "Pack thermals, a down coat and gloves.";
}
function condition(code: number) {
  if (code === 0) return "Clear";
  if (code <= 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 95) return "Thunderstorms";
  if (code >= 85 || (code >= 71 && code <= 77)) return "Snow";
  if (code >= 80) return "Showers";
  if ([56, 57, 66, 67].includes(code)) return "Freezing rain";
  if (code >= 61) return "Rain";
  return "Drizzle";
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
  const [result, set] = useState<Report | string>("Loading weather…"),
    [retry, again] = useState(0);
  useEffect(() => {
    let active = true;
    const now = Date.now(),
      diff = (Date.parse(day) - now) / 86_400_000;
    if (diff > 16 || diff < -2) {
      set(
        diff > 16
          ? "Check back closer to your trip for a forecast."
          : "Forecasts are unavailable for past dates.",
      );
      return;
    }
    let entry = cache.get(key);
    if (!entry || entry.until < now) {
      entry = { until: now + 30 * 60_000, value: load(lat, lng, day) };
      cache.set(key, entry);
    }
    set("Loading weather…");
    entry.value
      .then((f) => {
        if (active) set(f ?? "No forecast is available for this date.");
      })
      .catch(() => {
        cache.delete(key);
        if (active) set("Weather unavailable.");
      });
    return () => {
      active = false;
    };
  }, [key, lat, lng, day, retry]);
  const f = typeof result === "string" ? null : result;
  const href =
    f?.link && /^https:\/\/(?:www\.)?accuweather\.com\//i.test(f.link)
      ? f.link
      : japan;
  return (
    <div className="weather" aria-live="polite">
      {f ? (
        <>
          <div>
            <CloudSun />
            <strong>{f.sky}</strong>
            <span>Low {Math.round(f.low)}°C</span>
            <span>High {Math.round(f.high)}°C</span>
          </div>
          <div title="Based on the daytime high">
            <Shirt />
            {outfit(Math.round(f.high))}
          </div>
        </>
      ) : (
        <div>
          {String(result)}
          {String(result).includes("Weather unavailable") && (
            <button onClick={() => again(retry + 1)}>Retry</button>
          )}
        </div>
      )}
      <div className="source">
        {f && <span>{f.source} · Based on the high</span>}
        <a href={href} onClick={pause} target="_blank" rel="noreferrer">
          AccuWeather {href === japan ? "Japan" : "forecast"}
          <ExternalLink />
        </a>
      </div>
    </div>
  );
}
