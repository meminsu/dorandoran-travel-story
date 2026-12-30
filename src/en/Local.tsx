import { useState, useEffect } from "react";
import { iso1A2Code } from "@rapideditor/country-coder";
import money from "country-to-currency";
import {
  CloudSun,
  CloudRain,
  Cloud,
  Sun,
  Snowflake,
  Shirt,
  Wallet,
  Languages,
  ArrowRight,
} from "lucide-react";
import { condition, outfit } from "./Weather";

type Forecast = {
  timezone: string;
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
    time: string;
  };
  daily: {
    time: string[];
    temperature_2m_min: number[];
    temperature_2m_max: number[];
    weather_code: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
    uv_index_max: number[];
  };
};
type Rates = { rates: Record<string, number>; time_last_update_unix: number };
const cached = new Map<string, { expires: number; data: Promise<unknown> }>();
function useReport<T>(url: string, ttl: number) {
  const [value, set] = useState<T>(),
    [error, fail] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    const load = () => {
      let entry = cached.get(url);
      if (!entry || entry.expires < Date.now()) {
        const data = fetch(url, { signal: AbortSignal.timeout(9000) }).then(
          async (r) => {
            if (!r.ok) throw Error();
            const f = await r.json();
            if (
              !(f.rates?.USD && f.time_last_update_unix) &&
              !(f.daily?.time?.length && f.current?.time && f.timezone)
            )
              throw Error();
            return f;
          },
        );
        entry = { expires: Date.now() + ttl, data };
        cached.set(url, entry);
      }
      entry.data
        .then((v) => {
          if (live) {
            set(v as T);
            fail(false);
          }
        })
        .catch(() => {
          cached.delete(url);
          if (live) {
            fail(true);
            set(undefined);
          }
        });
    };
    load();
    const timer = setInterval(load, ttl);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [url, attempt, ttl]);
  return {
    value,
    status: error ? (
      <button
        onClick={() => {
          fail(false);
          retry(attempt + 1);
        }}
      >
        Retry
      </button>
    ) : (
      <p role="status">Loading…</p>
    ),
  };
}
function Sky({ code }: { code: number }) {
  const Icon =
    code === 0
      ? Sun
      : code < 3
        ? CloudSun
        : code <= 48
          ? Cloud
          : condition(code) === "Snow"
            ? Snowflake
            : CloudRain;
  return <Icon color={code < 3 ? "#d87404" : "#366893"} aria-hidden />;
}
const show = (n: number, unit = "°") =>
  Number.isFinite(n) ? Math.round(n) + unit : "–";
function Climate({ coords, date }: { coords: string; date: string }) {
  const [lat, lng] = coords.split(",");
  const { value: f, status } = useReport<Forecast>(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,wind_speed_10m_max&timezone=auto&forecast_days=16`,
    900000,
  );
  const [pick, choose] = useState(""),
    [today, focusToday] = useState(false),
    [now, tick] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(id);
  }, []);
  if (!f)
    return (
      <section>
        <h3>
          <CloudSun />
          Local weather
        </h3>
        {status}
      </section>
    );
  const { current: c, daily: d } = f,
    visit = d.time.indexOf(date),
    i =
      pick && d.time.includes(pick) ? d.time.indexOf(pick) : Math.max(0, visit),
    start = Math.min(
      Math.max(0, (today ? 0 : visit) - 2),
      Math.max(0, d.time.length - 5),
    ),
    high = d.temperature_2m_max[i],
    low = d.temperature_2m_min[i],
    rain = d.precipitation_probability_max[i],
    code = d.weather_code[i];
  return (
    <section>
      <h3>
        <CloudSun />
        Local weather
        <small>
          {new Date(now).toLocaleTimeString("en-US", {
            timeZone: f.timezone,
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          })}{" "}
          local
        </small>
      </h3>
      <div className="current">
        <div>
          <small>{c.time.slice(5).replace("T", " ")} update</small>
          <div>
            <strong>{show(c.temperature_2m)}</strong> Feels like{" "}
            {show(c.apparent_temperature)}
          </div>
          {Number.isFinite(c.weather_code) ? condition(c.weather_code) : "–"} ·
          Humidity {show(c.relative_humidity_2m, "%")}
        </div>
        <Sky code={c.weather_code} />
      </div>
      {visit > 2 && (
        <div className="period">
          <button
            aria-pressed={today}
            onClick={() => {
              focusToday(true);
              choose(d.time[0]);
            }}
          >
            From today
          </button>
          <button
            aria-pressed={!today}
            onClick={() => {
              focusToday(false);
              choose("");
            }}
          >
            Around visit
          </button>
        </div>
      )}
      <div className="daysStrip">
        {d.time.slice(start, start + 5).map((dt, k) => {
          const j = k + start;
          return (
            <button key={dt} aria-pressed={i === j} onClick={() => choose(dt)}>
              {j === 0 ? "Today" : dt.slice(5).replace("-", "/")}
              <Sky code={d.weather_code[j]} />
              <span>
                {show(d.temperature_2m_min[j])} /{" "}
                {show(d.temperature_2m_max[j])}
              </span>
            </button>
          );
        })}
      </div>
      {visit < 0 && <p>Forecast unavailable for your visit. Showing today instead.</p>}
      <div className="packing">
        <b>
          <Shirt size={17} />
          {d.time[i].slice(5).replace("-", "/")} {visit === i ? "Visit " : ""}
          Clothing
        </b>
        {Number.isFinite(high) && Number.isFinite(code) ? (
          <>
            {condition(code)} · Rain chance {show(rain, "%")}
            <br />
            {outfit(Math.round(high))}{" "}
            {Number.isFinite(low) && high - low >= 9
              ? "Add a layer in the morning. "
              : ""}
            {condition(code) === "Snow"
              ? "Wear shoes with good grip. "
              : rain >= 50 || code >= 51
                ? "Pack a raincoat. "
                : ""}
            {d.wind_speed_10m_max[i] >= 30
              ? "Check outdoor plans due to strong winds. "
              : ""}
            {d.uv_index_max[i] >= 6
              ? "Bring a hat and sunscreen."
              : ""}
          </>
        ) : (
          "Forecast unavailable."
        )}
      </div>
      <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
        Open-Meteo
      </a>{" "}
      · {f.timezone}
    </section>
  );
}
const names = new Intl.DisplayNames("en", { type: "currency" });
const units = Array.from(
  new Set([...Object.values(money), "MOP", "HKD", "USD", "EUR"]),
).sort();
function Exchange({ base }: { base: string }) {
  const { value: f, status } = useReport<Rates>(
    "https://open.er-api.com/v6/latest/KRW",
    3600000,
  );
  const [unit, change] = useState(base),
    [amount, enter] = useState(""),
    [fee, charge] = useState("0"),
    [manual, edit] = useState("");
  const rate = manual
      ? Number(manual)
      : unit === "KRW"
        ? 1
        : 1 / (f?.rates[unit] ?? 0),
    ok =
      Number.isFinite(rate) &&
      rate > 0 &&
      Number(fee) >= 0 &&
      Number(fee) <= 100;
  const won = (n: number) =>
    ok && Number.isFinite(n) && n >= 0
      ? Math.round(n * rate * (1 + Number(fee) / 100)).toLocaleString("en-US") +
        " KRW"
      : "–";
  const power =
    Number.isFinite(rate) && rate > 0
      ? 10 ** Math.max(0, Math.round(Math.log10(1000 / rate)))
      : 1;
  return (
    <section className="exchange">
      <h3>
        <Wallet />
        Convert to KRW
      </h3>
      <label>
        Payment currency
        <select
          value={unit}
          onChange={(e) => {
            change(e.target.value);
            edit("");
            enter("");
          }}
        >
          {units.map((v) => (
            <option key={v} value={v}>
              {v} · {names.of(v)}
            </option>
          ))}
        </select>
      </label>
      <div className="calc">
        <label>
          {unit} amount
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder="Enter amount"
            value={amount}
            onChange={(e) => enter(e.target.value)}
          />
        </label>
        <ArrowRight size={18} />
        <output>{won(Number(amount))}</output>
      </div>
      <div className="fees">
        <label>
          1 {unit} in KRW
          <input
            type="number"
            step="any"
            min="0"
            disabled={unit === "KRW"}
            placeholder={
              Number.isFinite(rate)
                ? String(Number(rate.toPrecision(6)))
                : "Manual"
            }
            value={manual}
            onChange={(e) => edit(e.target.value)}
          />
        </label>
        <label>
          Fee (%)
          <input
            type="number"
            inputMode="decimal"
            step="any"
            min="0"
            max="100"
            value={fee}
            onChange={(e) => charge(e.target.value)}
          />
        </label>
      </div>
      {unit !== "KRW" &&
        (manual
          ? "Manual rate · clear for automatic"
          : f
            ? f.rates[unit]
              ? `${new Date(f.time_last_update_unix * 1000).toISOString().slice(0, 10)} update (UTC)`
              : "Enter a manual exchange rate."
            : status)}
      {!ok && (manual || f || Number(fee) > 100 || Number(fee) < 0) ? (
        <p>Use a positive rate and a fee of 0–100%.</p>
      ) : null}
      {ok && (
        <>
          <h4>Comparison including fees</h4>
          {[1, 5, 10, 50].map((n) => (
            <div className="compare" key={n}>
              <span>
                {(n * power).toLocaleString()} {unit}
              </span>
              <b>{won(n * power)}</b>
            </div>
          ))}
        </>
      )}
      <p>Actual charges vary by provider.</p>
      <a
        href="https://www.exchangerate-api.com"
        target="_blank"
        rel="noreferrer"
      >
        Rates By ExchangeRate-API
      </a>
    </section>
  );
}
const phrases: Record<string, string[]> = {
  English: [
    "How much is this?",
    "Can I pay by card?",
    "Where is the restroom?",
    "How can I get here?",
    "Please call an ambulance.",
  ],
  Japanese: [
    "これはいくらですか？",
    "カードで払えますか？",
    "トイレはどこですか？",
    "ここへはどう行けばいいですか？",
    "救急車を呼んでください。",
  ],
  "Traditional Chinese": [
    "這個多少錢？",
    "可以刷卡嗎？",
    "洗手間在哪裡？",
    "請問怎麼去這裡？",
    "請幫我叫救護車。",
  ],
  "Simplified Chinese": [
    "这个多少钱？",
    "可以刷卡吗？",
    "洗手间在哪里？",
    "请问怎么去这里？",
    "请帮我叫救护车。",
  ],
  Vietnamese: [
    "Cái này bao nhiêu tiền?",
    "Tôi có thể trả bằng thẻ không?",
    "Nhà vệ sinh ở đâu?",
    "Làm thế nào để đến đây?",
    "Xin hãy gọi xe cấp cứu.",
  ],
  Thai: [
    "อันนี้ราคาเท่าไหร่",
    "จ่ายด้วยบัตรได้ไหม",
    "ห้องน้ำอยู่ที่ไหน",
    "ไปที่นี่อย่างไร",
    "ช่วยเรียกรถพยาบาลให้หน่อย",
  ],
  Spanish: [
    "¿Cuánto cuesta esto?",
    "¿Puedo pagar con tarjeta?",
    "¿Dónde está el baño?",
    "¿Cómo llego aquí?",
    "Llame a una ambulancia, por favor.",
  ],
  French: [
    "Combien ça coûte ?",
    "Puis-je payer par carte ?",
    "Où sont les toilettes ?",
    "Comment aller ici ?",
    "Appelez une ambulance, s’il vous plaît.",
  ],
};
function Speak({ country }: { country: string }) {
  const defaults: Record<string, string> = {
    JP: "Japanese",
    CN: "Simplified Chinese",
    MO: "Traditional Chinese",
    HK: "Traditional Chinese",
    TW: "Traditional Chinese",
    VN: "Vietnamese",
    TH: "Thai",
    FR: "French",
    ES: "Spanish",
    MX: "Spanish",
  };
  const [lang, set] = useState(defaults[country] || "English"),
    [num, choose] = useState(0);
  return (
    <section className="speak">
      <h3>
        <Languages />
        Travel phrases
        <select
          aria-label="Language"
          value={lang}
          onChange={(e) => set(e.target.value)}
        >
          {Object.keys(phrases).map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </h3>
      <div>
        {[
          "Price",
          "Card payment",
          "Restroom",
          "Directions",
          "Ambulance",
        ].map((p, i) => (
          <button key={p} aria-pressed={i === num} onClick={() => choose(i)}>
            {p}
          </button>
        ))}
      </div>
      <strong aria-live="polite">{phrases[lang][num]}</strong>
    </section>
  );
}
export default function Local({
  pos,
  date,
}: {
  pos: [number, number];
  date: string;
}) {
  const country = iso1A2Code([pos[1], pos[0]], { level: "territory" }) || "",
    unit = money[country as keyof typeof money],
    coords = pos.map((n) => n.toFixed(3)).join(",");
  return (
    <>
      <div className="localNote">
        {unit
          ? `${new Intl.DisplayNames("en", { type: "region" }).of(country)} · ${unit} suggested`
          : "Select a currency."}{" "}
        · Based on map pin
      </div>
      <div className="guideGrid">
        <Climate key={coords + date} coords={coords} date={date} />
        <Exchange key={country} base={unit || "USD"} />
        <Speak key={"lang" + country} country={country} />
      </div>
    </>
  );
}
