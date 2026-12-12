import { NextRequest, NextResponse } from "next/server";

export type CandidatePlace = {
  id: string;
  name: string;
  kind: "bath" | "drink" | "cinema" | "cafe" | "books" | "park" | "ramen";
  lat: number;
  lng: number;
};

const OVERPASS_URLS = [
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

// 瓶の言葉 → 追加で検索する場所
const JAR_RULES: { words: string[]; clause: string }[] = [
  { words: ["温泉", "銭湯", "サウナ"], clause: 'nwr["leisure"="sauna"]' },
  { words: ["甘いもの", "カフェ", "コーヒー"], clause: 'nwr["amenity"="cafe"]' },
  { words: ["映画"], clause: 'nwr["amenity"="cinema"]' },
  { words: ["本屋", "読書"], clause: 'nwr["shop"="books"]' },
  { words: ["夜さんぽ", "星を見る", "音楽", "chill", "sad"], clause: 'nwr["leisure"="park"]' },
  { words: ["ラーメン"], clause: 'nwr["cuisine"="ramen"]' },
];

type OverpassResponse = {
  elements?: Array<{
    id: number;
    type: string;
    lat?: number;
    lon?: number;
    center?: { lat: number; lon: number };
    tags?: Record<string, string>;
  }>;
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const lat = typeof body.lat === "number" ? body.lat : 35.6812;
    const lng = typeof body.lng === "number" ? body.lng : 139.7671;
    const radius = Math.min(Math.max(Number(body.radius ?? 3000), 500), 15000);
    const jar: string[] = Array.isArray(body.jar) ? body.jar : [];
    const allowDrink = body.allowDrink !== undefined ? Boolean(body.allowDrink) : jar.includes("お酒");

    const around = `(around:${radius},${lat},${lng})`;

    const drinkClause = allowDrink ? `nwr["amenity"~"^(bar|pub)$"]${around};` : "";

    const extraClauses = JAR_RULES
      .filter((r) => r.words.some((w) => jar.includes(w)))
      .map((r) => `${r.clause}${around};`)
      .join("\n");

    // 該当する瓶の言葉がないときだけ、カフェを予備で入れる
    const fallbackCafe = extraClauses ? "" : `nwr["amenity"="cafe"]${around};`;

    const overpassQuery = `
      [out:json][timeout:25];
      (
        nwr["amenity"="public_bath"]${around};
        ${extraClauses}
        ${fallbackCafe}
        ${drinkClause}
      );
      out center 40;
    `;

    let data: OverpassResponse | null = null;

    for (const url of OVERPASS_URLS) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "konya-plan-app/0.1 (student project)",
          },
          body: `data=${encodeURIComponent(overpassQuery)}`,
          cache: "no-store",
        });

        if (!res.ok) {
          console.error("[overpass]", url, "status", res.status);
          continue;
        }

        const text = await res.text();
        let json: OverpassResponse;
        try {
          json = JSON.parse(text) as OverpassResponse;
        } catch {
          console.error("[overpass]", url, "not JSON:", text.slice(0, 200));
          continue;
        }

        if (!Array.isArray(json.elements)) {
          console.error("[overpass]", url, "no elements:", text.slice(0, 200));
          continue;
        }

        data = json;
        break;
      } catch (e) {
        console.error("[overpass]", url, "fetch error:", e);
      }
    }

    if (!data) {
      return NextResponse.json({ error: "Overpass API failed" }, { status: 502 });
    }

    const places: CandidatePlace[] = (data.elements ?? [])
      .map((el): CandidatePlace | null => {
        const pLat = el.lat ?? el.center?.lat;
        const pLng = el.lon ?? el.center?.lon;
        const t = el.tags ?? {};
        const name = t["name:ja"] || t.name;
        if (typeof pLat !== "number" || typeof pLng !== "number" || !name) return null;

        const kind: CandidatePlace["kind"] | null =
          t.amenity === "public_bath" || t.leisure === "sauna" ? "bath"
          : t.amenity === "bar" || t.amenity === "pub" ? "drink"
          : t.amenity === "cinema" ? "cinema"
          : t.amenity === "cafe" ? "cafe"
          : t.shop === "books" ? "books"
          : t.leisure === "park" ? "park"
          : t.cuisine === "ramen" ? "ramen"
          : null;

        if (!kind) return null;
        if (kind === "drink" && !allowDrink) return null;

        return { id: `${el.type}-${el.id}`, name, kind, lat: pLat, lng: pLng };
      })
      .filter((p): p is CandidatePlace => p !== null);

    // 種類ごとに最大6件（特定の種類で枠が埋まらないように）
    const perKind: Record<string, number> = {};
    const limited = places.filter((p) => {
      perKind[p.kind] = (perKind[p.kind] ?? 0) + 1;
      return perKind[p.kind] <= 6;
    });

    console.log("places:", limited.length, limited.map((p) => `${p.kind}:${p.name}`));

    return NextResponse.json({ places: limited });
  } catch (err) {
    console.error("[/api/places]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}