"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { getCurrentLocation } from "@/lib/location";
import { fetchRoute, pickSpot, searchPlaces, searchRadius, type Route } from "@/lib/spots";
import type { Spot, Step, Transport } from "@/lib/types";

// Leaflet はブラウザでしか動かないため、サーバー側では描画しない
const LeafletMap = dynamic(() => import("@/components/LeafletMap"), { ssr: false });

type Props = { step: Step; transport: Transport; minutes: number };

export default function PlanMap({ step, transport, minutes }: Props) {
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState("");
  const [spot, setSpot] = useState<Spot | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // 同じ検索を繰り返さないための控え
  const found = useRef(new Map<string, Spot>());

  useEffect(() => {
    getCurrentLocation()
      .then(setLocation)
      .catch(() => setError("現在地を取得できませんでした"));
  }, []);

  useEffect(() => {
    setSpot(null);
    setRoute(null);
    setStatus("");
    setFailed(false);
    // 行き先があるのは温泉の予定だけ
    if (!location || step.place !== "bath") return;

    let cancelled = false;
    const { latitude, longitude } = location;

    (async () => {
      let target = step.spot ?? found.current.get(step.text);
      if (!target) {
        setStatus("周辺を検索中...");
        const spots = await searchPlaces(latitude, longitude, searchRadius(minutes));
        target = pickSpot(spots, step.text, latitude, longitude);
        if (!target) {
          if (!cancelled) setStatus("周辺に温泉・銭湯が見つかりませんでした");
          return;
        }
        found.current.set(step.text, target);
      }
      if (cancelled) return;
      setSpot(target);
      setStatus(`${target.name}　経路を検索中...`);

      try {
        const next = await fetchRoute(latitude, longitude, target, transport);
        if (cancelled) return;
        setRoute(next);
        setStatus(`${target.name}　約${next.minutes}分・${(next.meters / 1000).toFixed(1)}km`);
      } catch {
        if (cancelled) return;
        setStatus(`${target.name}　経路を取得できませんでした`);
        setFailed(true);
      }
    })().catch(() => {
      if (cancelled) return;
      setStatus("周辺検索に失敗しました");
      setFailed(true);
    });

    return () => {
      cancelled = true;
    };
  }, [location, step, transport, minutes, attempt]);

  const places = useMemo(
    () => (spot ? [{ latitude: spot.lat, longitude: spot.lng, name: spot.name }] : undefined),
    [spot],
  );

  return (
    <>
      <div className="plan-map">
        {location ? (
          <LeafletMap currentLocation={location} places={places} route={route?.points} height={220} />
        ) : (
          <p>{error || "現在地を取得中..."}</p>
        )}
      </div>
      {status && (
        <figcaption aria-live="polite">
          {status}
          {failed && <button type="button" onClick={() => setAttempt((n) => n + 1)}>再試行</button>}
        </figcaption>
      )}
    </>
  );
}
