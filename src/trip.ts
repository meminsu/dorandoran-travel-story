import { z } from "zod";
export const modes = ["도보", "자동차", "비행기", "기차", "지하철"] as const;
export const hair = [
  "짧은 머리",
  "긴 머리",
  "양갈래",
  "모자",
  "옆가르마",
  "생머리",
  "똥머리",
  "곱슬머리",
  "비니",
  "밀짚모자",
] as const;
export const wear = [
  "티셔츠",
  "멜빵바지",
  "원피스",
  "줄무늬",
  "탐험 조끼",
  "여행 재킷",
  "숲속 튜닉",
  "가죽 갑옷",
  "후드티",
  "목도리 코트",
] as const;
const person = z.object({
  name: z.string().trim().min(1).max(12),
  sex: z.enum(["남성", "여성"]),
  hair: z.enum(hair),
  tint: z
    .string()
    .regex(/^#[a-f0-9]{6}$/i)
    .optional(),
  wear: z.enum(wear),
  color: z.string().regex(/^#[a-f0-9]{6}$/i),
  kid: z.boolean(),
});
const point = z.object({
  stamp: z.boolean().optional(),
  name: z.string().trim().min(1).max(60),
  time: z.iso.time({ precision: -1 }),
  note: z.string().max(1500),
  mode: z.enum(modes),
  pos: z.tuple([z.number().min(-85).max(85), z.number().min(-180).max(180)]),
});
export const schema = z.object({
  title: z.string().trim().min(1).max(40),
  start: z.iso.date(),
  family: person.array().min(1).max(10),
  days: point.array().min(1).max(50).array().min(1).max(60),
  sample: z.boolean().optional(),
});
export type Trip = z.infer<typeof schema>;
export type Person = z.infer<typeof person>;
export type Stop = z.infer<typeof point>;
export function date(t: Trip, i: number, year = false) {
  const d = new Date(Date.parse(t.start) + i * 86_400_000);
  return `${year ? d.getUTCFullYear() + "." : ""}${d.getUTCMonth() + 1}.${d.getUTCDate()}(${"일월화수목금토"[d.getUTCDay()]})`;
}
const p = (
  name: string,
  time: string,
  x: number,
  y: number,
  note: string,
  mode: Stop["mode"] = "도보",
): Stop => ({ name, time, pos: [x, y], note, mode });
export const sample: Trip = {
  title: "오사카 가족여행",
  start: "2027-01-10",
  sample: true,
  family: [
    {
      name: "아빠",
      sex: "남성",
      hair: hair[0],
      wear: wear[0],
      color: "#3284ef",
      kid: false,
    },
    {
      name: "엄마",
      sex: "여성",
      hair: hair[1],
      wear: wear[2],
      color: "#ff6265",
      kid: false,
    },
    {
      name: "준이",
      sex: "남성",
      hair: hair[3],
      wear: wear[1],
      color: "#ffb51c",
      kid: true,
    },
    {
      name: "유나",
      sex: "여성",
      hair: hair[2],
      wear: wear[3],
      color: "#ad78ee",
      kid: true,
    },
  ],
  days: [
    [
      p(
        "간사이 국제공항 도착",
        "09:30",
        34.4361,
        135.2435,
        "짐을 찾고 난바행 열차를 타요.",
        "비행기",
      ),
      p(
        "난바역",
        "11:30",
        34.6636,
        135.5019,
        "숙소에 짐을 맡기고 우동으로 점심을 먹어요.",
        "기차",
      ),
      p(
        "신사이바시 쇼핑 거리",
        "15:00",
        34.6721,
        135.501,
        "상점가를 걸으며 기념품을 골라요.",
      ),
      p(
        "도톤보리",
        "18:00",
        34.6687,
        135.5013,
        "글리코 간판 앞에서 가족사진을 찍고 타코야키를 나눠 먹어요.",
      ),
    ],
    [
      p(
        "오사카성",
        "10:00",
        34.6873,
        135.5262,
        "천수각을 배경으로 사진을 찍고 해자를 따라 걸어요.",
        "기차",
      ),
      p(
        "나카노시마 공원",
        "12:30",
        34.6922,
        135.5086,
        "강변에서 점심을 먹고 잠시 쉬어요.",
        "자동차",
      ),
      p(
        "오사카역",
        "15:00",
        34.7025,
        135.4959,
        "우메다에서 쇼핑하고 디저트를 먹어요.",
        "지하철",
      ),
      p(
        "우메다 스카이 빌딩",
        "17:00",
        34.7053,
        135.4901,
        "전망대에서 오사카의 노을과 야경을 감상해요.",
      ),
    ],
    [
      p(
        "유니버설시티역",
        "08:30",
        34.6678,
        135.4381,
        "오늘 타고 싶은 놀이기구를 하나씩 골라요.",
        "기차",
      ),
      p(
        "유니버설 스튜디오 재팬",
        "09:00",
        34.6654,
        135.4323,
        "온 가족이 놀이기구를 타고 공연도 즐겨요.",
      ),
      p(
        "유니버설 시티워크 오사카",
        "18:00",
        34.6678,
        135.4365,
        "저녁을 먹으며 오늘 가장 재미있었던 순간을 이야기해요.",
      ),
    ],
    [
      p(
        "구로몬 시장",
        "09:30",
        34.6654,
        135.5063,
        "시장 구경을 하며 아침 간식을 골라요.",
      ),
      p("난바역", "11:30", 34.6636, 135.5019, "짐을 챙겨 공항으로 출발해요."),
      p(
        "간사이 국제공항",
        "13:00",
        34.4361,
        135.2435,
        "탑승 수속을 마치고 마지막으로 오사카 여행 사진을 함께 봐요.",
        "기차",
      ),
    ],
  ],
};
