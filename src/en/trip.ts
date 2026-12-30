import { z } from "zod";
export const modes = ["도보", "자동차", "비행기", "기차","지하철"] as const;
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
  return d.toLocaleDateString("en-US",{timeZone:"UTC",month:"short",day:"numeric",year:year?"numeric":undefined});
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
  title: "Osaka Family Trip",
  start: "2027-01-10",
  sample: true,
  family: [
    {
      name: "Dad",
      sex: "남성",
      hair: hair[0],
      wear: wear[0],
      color: "#3284ef",
      kid: false,
    },
    {
      name: "Mom",
      sex: "여성",
      hair: hair[1],
      wear: wear[2],
      color: "#ff6265",
      kid: false,
    },
    {
      name: "Jun",
      sex: "남성",
      hair: hair[3],
      wear: wear[1],
      color: "#ffb51c",
      kid: true,
    },
    {
      name: "Yuna",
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
        "Arrival at Kansai International Airport",
        "09:30",
        34.4361,
        135.2435,
        "Pick up our bags and catch the train to Namba.",
        "비행기",
      ),
      p(
        "Namba Station",
        "11:30",
        34.6636,
        135.5019,
        "Drop off our bags and grab udon for lunch.",
        "기차",
      ),
      p(
        "Shinsaibashi Shopping Street",
        "15:00",
        34.6721,
        135.501,
        "Browse the shops and pick out souvenirs.",
      ),
      p(
        "Dotonbori",
        "18:00",
        34.6687,
        135.5013,
        "Take a family photo by the Glico sign and share some takoyaki.",
      ),
    ],
    [
      p(
        "Osaka Castle",
        "10:00",
        34.6873,
        135.5262,
        "Take photos with the castle in the background and stroll along the moat.",
        "기차",
      ),
      p(
        "Nakanoshima Park",
        "12:30",
        34.6922,
        135.5086,
        "Have lunch and take a break by the river.",
        "자동차",
      ),
      p(
        "Osaka Station",
        "15:00",
        34.7025,
        135.4959,
        "Go shopping in Umeda and stop for dessert.",
        "지하철",
      ),
      p(
        "Umeda Sky Building",
        "17:00",
        34.7053,
        135.4901,
        "Watch the sun set and the city lights come on from the observation deck.",
      ),
    ],
    [
      p(
        "Universal City Station",
        "08:30",
        34.6678,
        135.4381,
        "Everyone picks one ride for today.",
        "기차",
      ),
      p(
        "Universal Studios Japan",
        "09:00",
        34.6654,
        135.4323,
        "Enjoy the rides and catch a show together.",
      ),
      p(
        "Universal CityWalk Osaka",
        "18:00",
        34.6678,
        135.4365,
        "Share our favorite moments from the day over dinner.",
      ),
    ],
    [
      p(
        "Kuromon Market",
        "09:30",
        34.6654,
        135.5063,
        "Pick out breakfast snacks at the market.",
      ),
      p("Namba Station", "11:30", 34.6636, 135.5019, "Collect our bags and head to the airport."),
      p(
        "Kansai International Airport",
        "13:00",
        34.4361,
        135.2435,
        "Check in for the flight and look through our Osaka photos together.",
        "기차",
      ),
    ],
  ],
};

// Stable values keep trip exports compatible with the original Korean edition.
export const label: Record<Stop['mode'] | Person['hair'] | Person['wear'],string> = {
  도보:'Walk',자동차:'Car',비행기:'Flight',기차:'Train',지하철:'Subway',
  '짧은 머리':'Short','긴 머리':'Long',양갈래:'Pigtails',모자:'Cap',옆가르마:'Side part',생머리:'Straight',똥머리:'Bun',곱슬머리:'Curly',비니:'Beanie',밀짚모자:'Straw hat',
  티셔츠:'T-shirt',멜빵바지:'Overalls',원피스:'Dress',줄무늬:'Stripes','탐험 조끼':'Vest','여행 재킷':'Jacket','숲속 튜닉':'Tunic','가죽 갑옷':'Armor',후드티:'Hoodie','목도리 코트':'Coat',
}
