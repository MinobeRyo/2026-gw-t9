import { NextRequest, NextResponse } from "next/server";
import type { Transport } from "@/lib/types";
import type { CandidatePlace } from "@/app/api/places/route";

const ORS_PROFILE: Record<Transport, string> = {
  walk: "foot-walking",
  bike: "cycling-regular",
  car: "driving-car",
};

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.ORS_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "ORS_API_KEY is missing" }, { status: 500 });
    }

    const body = await req.json().catch(() => ({}));
    const originLat = typeof body.lat === "number" ? body.lat : 35.6812;
    const originLng = typeof body.lng === "number" ? body.lng : 139.7671;
    const transport: Transport =
      body.transport === "bike" || body.transport === "car" ? body.transport : "walk";
    const maxMinutes = typeof body.minutes === "number" ? body.minutes : 30;
    const places: CandidatePlace[] = Array.isArray(body.places) ? body.places : [];

    if (places.length === 0) {
      return NextResponse.json({ places: [] });
    }

    const locations = [
      [originLng, originLat],
      ...places.map((p) => [p.lng, p.lat]),
    ];

    const res = await fetch(
      `https://api.openrouteservice.org/v2/matrix/${ORS_PROFILE[transport]}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: apiKey,
        },
        body: JSON.stringify({
          locations,
          sources: [0],
          destinations: places.map((_, i) => i + 1),
          metrics: ["duration", "distance"],
        }),
        cache: "no-store",
      },
    );

    if (!res.ok) {
      console.error("[/api/route-time] ORS status:", res.status, await res.text());
      return NextResponse.json({ error: "OpenRouteService failed" }, { status: 502 });
    }

    const json = (await res.json()) as {
      durations?: number[][];
      distances?: number[][];
    };

    const durations = json.durations?.[0] ?? [];
    const distances = json.distances?.[0] ?? [];

    const filtered = places
      .map((place, idx) => {
        const sec = durations[idx];
        if (typeof sec !== "number" || Number.isNaN(sec)) return null;
        const durationMinutes = Math.max(1, Math.round(sec / 60));
        return {
          ...place,
          durationMinutes,
          distanceMeters: typeof distances[idx] === "number" ? Math.round(distances[idx]) : undefined,
        };
      })
      .filter(
        (item): item is NonNullable<typeof item> =>
          item !== null && item.durationMinutes <= maxMinutes,
      )
      .sort((a, b) => a.durationMinutes - b.durationMinutes);

    return NextResponse.json({ places: filtered });
  } catch (err) {
    console.error("[/api/route-time]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
