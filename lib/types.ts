export type Transport = "walk" | "bike" | "car";

export type Conditions = {
  jar: string[];
  transport: Transport;
  minutes: number; // 片道の上限
  start: number; // 30分単位（37 = 18:30）
  end: number;
};

export type Place = "home" | "bath" | "spot";

export type Spot = { name: string; lat: number; lng: number };

// 周辺検索で見つかった候補
export type CandidatePlace = Spot & {
  id: string;
  kind: "bath" | "drink" | "cinema" | "cafe" | "books" | "park" | "ramen";
};

export type Step = {
  time: string;
  text: string;
  place: Place;
  move?: boolean; // 次の予定へ移動がある
  spot?: Spot; // 周辺検索で見つけた行き先の座標
};

export type Plan = {
  id: string;
  title: string;
  note: string;
  tags: string[];
  steps: Step[];
};