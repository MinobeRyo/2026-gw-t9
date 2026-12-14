export type Transport = "walk" | "bike" | "car";

export type Conditions = {
  jar: string[];
  transport: Transport;
  minutes: number; // 片道の上限
  start: number; // 30分単位（37 = 18:30）
  end: number;
};

export type Place = "home" | "bath" | "spot";

export type Step = {
  time: string;
  text: string;
  place: Place;
  move?: boolean; // 次の予定へ移動がある
};

export type Plan = {
  id: string;
  title: string;
  note: string;
  tags: string[];
  steps: Step[];
};