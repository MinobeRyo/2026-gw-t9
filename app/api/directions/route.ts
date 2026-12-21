import { NextRequest, NextResponse } from "next/server";
import type { Transport } from "@/lib/types";

const ORS_PROFILE: Record<Transport, string> = {
  walk: "foot-walking",
  bike: "cycling-regular",
  car: "driving-car",
};

type Point = { lat?: unknown; lng?: unknown };
const isPoint = (p: Point | undefined) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng);

// 現在地から目的地までの道順を OpenRouteService で調べる
export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.ORS_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "ORS_API_KEY is missing" }, { status: 500 });
    }

    const { from, to, transport } = await req.json().catch(() => ({}));
    if (!isPoint(from) || !isPoint(to)) {
      return NextResponse.json({ error: "from / to is required" }, { status: 400 });
    }
    const profile = ORS_PROFILE[transport as Transport] ?? ORS_PROFILE.walk;

    const res = await fetch(`https://api.openrouteservice.org/v2/directions/${profile}/geojson`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: apiKey },
      body: JSON.stringify({ coordinates: [[from.lng, from.lat], [to.lng, to.lat]] }),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("[/api/directions] ORS status:", res.status, await res.text());
      return NextResponse.json({ error: "OpenRouteService failed" }, { status: 502 });
    }

    const feature = (await res.json()).features?.[0];
    if (!feature) {
      return NextResponse.json({ error: "Route not found" }, { status: 502 });
    }

    return NextResponse.json({
      // ORS は [経度, 緯度]、Leaflet は [緯度, 経度] の順
      points: (feature.geometry.coordinates as [number, number][]).map(([lng, lat]) => [lat, lng]),
      minutes: Math.max(1, Math.round((feature.properties.summary.duration ?? 0) / 60)),
      meters: Math.round(feature.properties.summary.distance ?? 0),
    });
  } catch (err) {
    console.error("[/api/directions]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
