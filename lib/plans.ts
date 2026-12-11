// 仮のプラン。Gemini 連携（app/api/plan）ができたら置き換える。
import type { Conditions, Plan } from "./types";

const PLANS: Plan[] = [
  {
    id: "bath",
    title: "湯けむりに ほどける夜",
    note: "動きたくない日こそ、先に温まる。帰ったらもう何もしなくていい。",
    tags: ["温泉", "銭湯", "サウナ", "まったり", "眠い", "映画"],
    steps: [
      { time: "18:30", text: "ゆの里温泉", place: "bath", move: true },
      { time: "20:00", text: "帰宅", place: "home" },
      { time: "20:30", text: "映画『夜のピクニック』", place: "home" },
      { time: "22:40", text: "寝る前のプレイリスト", place: "home" },
    ],
  },
  {
    id: "home",
    title: "毛布から 出ない夜",
    note: "今日は外に出ない。それも立派な予定。",
    tags: ["動きたくない", "ぼーっと", "誰とも話さない", "ひとりになりたい", "泣きたい", "甘いもの", "ラーメン", "自炊"],
    steps: [
      { time: "18:30", text: "あたたかいラーメン", place: "home" },
      { time: "19:30", text: "映画を一本", place: "home" },
      { time: "21:30", text: "甘いもの", place: "home" },
      { time: "22:30", text: "音楽を流して寝る", place: "home" },
    ],
  },
  {
    id: "walk",
    title: "遠回りして 帰る夜",
    note: "chill な曲を連れて、少しだけ外の空気を。",
    tags: ["chill", "sad", "夜さんぽ", "音楽", "星を見る", "わくわく", "本屋"],
    steps: [
      { time: "18:30", text: "音楽を聴きながら散歩", place: "home", move: true },
      { time: "19:15", text: "温泉", place: "bath", move: true },
      { time: "21:00", text: "帰宅", place: "home" },
      { time: "21:30", text: "ぼーっとする", place: "home" },
    ],
  },
];

// お酒は帰宅後（温泉のあと）にだけ足す
function withDrink(plan: Plan): Plan {
  const steps = [...plan.steps];
  const last = steps.length - 1;
  steps.splice(last, 0, { time: steps[last - 1].time, text: "お酒を一杯", place: "home" });
  return { ...plan, steps };
}

// 瓶の言葉と多く重なる順に並べる
export function rankPlans({ jar }: Conditions): Plan[] {
  const score = (p: Plan) => p.tags.filter((t) => jar.includes(t)).length;
  const ranked = [...PLANS].sort((a, b) => score(b) - score(a));
  return jar.includes("お酒") ? ranked.map(withDrink) : ranked;
}

export const formatTime = (n: number) => `${Math.floor(n / 2)}:${n % 2 ? "30" : "00"}`;
