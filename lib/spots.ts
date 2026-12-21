import type { CandidatePlace, Spot, Transport } from "./types";

// Overpass の公開サーバーはブラウザからの利用を想定しているため、サーバーを経由せず直接問い合わせる
const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

export const searchRadius = (minutes: number) => Math.min(Math.max(minutes * 120, 1500), 12000);

type Element = {
  id: number;
  type: string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

// 同じ条件の検索は結果を使い回して、公開サーバーへの問い合わせを減らす
const cache = new Map<string, Promise<CandidatePlace[]>>();

export function searchPlaces(lat: number, lng: number, radius: number, allowDrink = false): Promise<CandidatePlace[]> {
  const around = `(around:${radius},${lat},${lng})`;
  // 件数の上限は温泉とバーで別にする。まとめると、バーが多い場所で温泉が漏れる
  const query = [
    "[out:json][timeout:15];",
    `nwr["amenity"="public_bath"]${around};out center 25;`,
    allowDrink ? `nwr["amenity"~"^(bar|pub)$"]${around};out center 15;` : "",
  ].join("");

  let result = cache.get(query);
  if (!result) {
    result = runQuery(query);
    cache.set(query, result);
    result.catch(() => cache.delete(query));
  }
  return result;
}

async function runQuery(query: string): Promise<CandidatePlace[]> {
  // 混雑していることがあるので、全部だめなら間をあけて試し直す
  for (const delay of [0, 2000, 5000]) {
    await new Promise((resolve) => setTimeout(resolve, delay));

    for (const url of OVERPASS_URLS) {
      try {
        const res = await fetch(url, {
          method: "POST",
          body: new URLSearchParams({ data: query }),
          signal: AbortSignal.timeout(20000),
        });
        if (!res.ok) continue;
        // 失敗でも 200 が返ることがあるので、中身で成功かどうかを判断する
        const json = (await res.json()) as { elements?: Element[]; remark?: string };
        if (!json.elements || (json.elements.length === 0 && json.remark)) continue;

        return json.elements.flatMap((el): CandidatePlace[] => {
          const spotLat = el.lat ?? el.center?.lat;
          const spotLng = el.lon ?? el.center?.lon;
          const name = el.tags?.["name:ja"] || el.tags?.name;
          if (typeof spotLat !== "number" || typeof spotLng !== "number" || !name) return [];
          const kind = el.tags?.amenity === "public_bath" ? "bath" : "drink";
          return [{ id: `${el.type}-${el.id}`, name, kind, lat: spotLat, lng: spotLng }];
        });
      } catch {
        // 次のサーバーを試す
      }
    }
  }
  throw new Error("周辺検索に失敗しました");
}

// 予定の名前と一致する店を優先し、なければ一番近い店を選ぶ
export function pickSpot(spots: Spot[], text: string, lat: number, lng: number): Spot | undefined {
  const distance = (s: Spot) => Math.hypot(s.lat - lat, (s.lng - lng) * Math.cos((lat * Math.PI) / 180));
  return spots.find((s) => text.includes(s.name)) ?? [...spots].sort((a, b) => distance(a) - distance(b))[0];
}

export type Route = { points: [number, number][]; minutes: number; meters: number };

export async function fetchRoute(lat: number, lng: number, to: Spot, transport: Transport): Promise<Route> {
  const res = await fetch("/api/directions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ from: { lat, lng }, to: { lat: to.lat, lng: to.lng }, transport }),
  });
  if (!res.ok) throw new Error("経路の取得に失敗しました");
  return res.json();
}
