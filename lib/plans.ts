// 仮のプランと、API連携によるプラン取得・キャッシュ管理
import type { CandidatePlace, Conditions, Plan } from "./types";

const FALLBACK_PLANS: Plan[] = [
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

const GENERATED_PLANS_KEY = "konya-generated-plans";

function withDrink(plan: Plan): Plan {
  const steps = [...plan.steps];
  const last = steps.length - 1;
  if (last >= 1) {
    steps.splice(last, 0, { time: steps[last - 1].time, text: "お酒を一杯", place: "home" });
  }
  return { ...plan, steps };
}

export function rankPlans({ jar }: Conditions): Plan[] {
  const score = (p: Plan) => p.tags.filter((t) => jar.includes(t)).length;
  const ranked = [...FALLBACK_PLANS].sort((a, b) => score(b) - score(a));
  return jar.includes("お酒") ? ranked.map(withDrink) : ranked;
}

export const formatTime = (n: number) => `${Math.floor(n / 2)}:${n % 2 ? "30" : "00"}`;

export function saveGeneratedPlans(plans: Plan[]): void {
  try {
    sessionStorage.setItem(GENERATED_PLANS_KEY, JSON.stringify(plans));
  } catch {
    // ストレージが使えない環境は無視
  }
}

export function loadGeneratedPlans(): Plan[] | null {
  try {
    const raw = sessionStorage.getItem(GENERATED_PLANS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as Plan[]) : null;
  } catch {
    return null;
  }
}

async function getCurrentCoords(): Promise<{ lat: number; lng: number }> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return { lat: 35.6812, lng: 139.7671 };
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve({ lat: 35.6812, lng: 139.7671 }),
      { timeout: 4000 },
    );
  });
}

export async function fetchPlansFromApi(conditions: Conditions): Promise<Plan[]> {
  const { lat, lng } = await getCurrentCoords();

  const radius = Math.min(Math.max(conditions.minutes * 120, 1500), 12000);

  // 1. 周辺検索
  const placesRes = await fetch("/api/places", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      lat,
      lng,
      radius,
      jar: conditions.jar,
      allowDrink: conditions.jar.includes("お酒"),
    }),
  });
  const placesJson = placesRes.ok ? await placesRes.json() : { places: [] };
  const rawPlaces = Array.isArray(placesJson.places) ? placesJson.places : [];

  // 2. 移動時間計算
  const routeRes = await fetch("/api/route-time", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      lat,
      lng,
      transport: conditions.transport,
      minutes: conditions.minutes,
      places: rawPlaces,
    }),
  });
  const routeJson = routeRes.ok ? await routeRes.json() : { places: rawPlaces };
  const candidates = Array.isArray(routeJson.places) ? routeJson.places : rawPlaces;

  // 3. プラン生成
  const planRes = await fetch("/api/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      conditions,
      lat,
      lng,
      candidates,
    }),
  });

  if (!planRes.ok) {
    throw new Error("プラン生成APIの呼び出しに失敗しました");
  }

  const planJson = (await planRes.json()) as { plans?: Plan[] };
  const plans = Array.isArray(planJson.plans) && planJson.plans.length > 0
    ? planJson.plans
    : rankPlans(conditions);

  // 周辺検索で取得した座標を、同じ名前の予定に持たせて一緒に保存する
  const withSpots = plans.map((plan) => ({
    ...plan,
    steps: plan.steps.map((step) => {
      const place = step.place === "bath"
        ? (candidates as CandidatePlace[]).find((c) => c.kind === "bath" && step.text.includes(c.name))
        : undefined;
      return place ? { ...step, spot: { name: place.name, lat: place.lat, lng: place.lng } } : step;
    }),
  }));

  saveGeneratedPlans(withSpots);
  return withSpots;
}
