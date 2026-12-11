import { NextRequest, NextResponse } from "next/server";

export type CandidatePlace = {
  id: string;
  name: string;
  kind: "bath" | "drink";
  lat: number;
  lng: number;
};

const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const lat = typeof body.lat === "number" ? body.lat : 35.6812;
    const lng = typeof body.lng === "number" ? body.lng : 139.7671;
    const radius = Math.min(Math.max(Number(body.radius ?? 3000), 500), 15000);
    const jar: string[] = Array.isArray(body.jar) ? body.jar : [];
    const allowDrink = body.allowDrink !== undefined ? Boolean(body.allowDrink) : jar.includes("お酒");

    const drinkClause = allowDrink
      ? `nwr["amenity"~"^(bar|pub)$"](around:${radius},${lat},${lng});`
      : "";

    const overpassQuery = `
      [out:json][timeout:15];
      (
        nwr["amenity"="public_bath"](around:${radius},${lat},${lng});
        ${drinkClause}
      );
      out center 25;
    `;

    let data: {
      elements?: Array<{
        id: number;
        type: string;
        lat?: number;
        lon?: number;
        center?: { lat: number; lon: number };
        tags?: Record<string, string>;
      }>;
    } | null = null;

    for (const url of OVERPASS_URLS) {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: overpassQuery,
        cache: "no-store",
      });
      if (res.ok) {
        data = await res.json();
        break;
      }
    }

    if (!data) {
      return NextResponse.json({ error: "Overpass API failed" }, { status: 502 });
    }

    const places: CandidatePlace[] = (data.elements ?? [])
      .map((el): CandidatePlace | null => {
        const pLat = el.lat ?? el.center?.lat;
        const pLng = el.lon ?? el.center?.lon;
        const tags = el.tags ?? {};
        const name = tags["name:ja"] || tags.name;
        if (typeof pLat !== "number" || typeof pLng !== "number" || !name) return null;

        const kind: "bath" | "drink" = tags.amenity === "public_bath" ? "bath" : "drink";
        if (kind === "drink" && !allowDrink) return null;

        return {
          id: `${el.type}-${el.id}`,
          name,
          kind,
          lat: pLat,
          lng: pLng,
        };
      })
      .filter((p): p is CandidatePlace => p !== null)
      .slice(0, 20);

    return NextResponse.json({ places });
  } catch (err) {
    console.error("[/api/places]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
