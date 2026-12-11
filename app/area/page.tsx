"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useConditions } from "@/components/ConditionsContext";
import { getCurrentLocation } from "@/lib/location";
import { getWeather } from "@/lib/weather";
import TimeSelector from "@/components/TimeSelector";
import TransportSelector from "@/components/TransportSelector";

const LeafletMap = dynamic(
  () => import("@/components/LeafletMap"),
  { ssr: false }
);

const SPEED = {
  walk: 0.08,
  bike: 0.25,
  car: 0.4,
} as const;

export default function AreaPage() {
  const { conditions, update } = useConditions();

  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [locationError, setLocationError] = useState("");

  const [weather, setWeather] = useState<{
    temperature: number;
    weather: string;
  } | null>(null);

  const [weatherError, setWeatherError] = useState("");
  const [now, setNow] = useState<Date | null>(null);

  // 現在地を取得
  useEffect(() => {
    getCurrentLocation()
      .then(setLocation)
      .catch(() => {
        setLocationError("現在地を取得できませんでした");
      });
  }, []);

  // 現在地の天気を取得
  useEffect(() => {
    if (!location) return;

    getWeather(location.latitude, location.longitude)
      .then(setWeather)
      .catch(() => {
        setWeatherError("天気を取得できませんでした");
      });
  }, [location]);

  // 現在時刻を取得・更新
  useEffect(() => {
    setNow(new Date());

    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const { transport, minutes, start, end } = conditions;
  const kmPerMinute = SPEED[transport];

  // 現在時刻を分に変換
  const currentMinutes = now
    ? now.getHours() * 60 + now.getMinutes()
    : 0;

  // 開始時刻と終了時刻を分に変換
  const startMinutes = Math.round(start * 30);
  const endMinutes = Math.round(end * 30);

  // 終了時刻までの残り時間
  const remainingMinutes = now
    ? Math.max(0, endMinutes - currentMinutes)
    : 0;

  // プランに使える時間
  const planMinutes = Math.max(
    0,
    endMinutes - startMinutes
  );

  return (
    <main className="screen">
      <header className="row">
        <Link href="/" className="back">
          ← 雲に戻る
        </Link>
        <h1>どこまで行く？</h1>
      </header>

      {/* 現在時刻 */}
      {now && (
        <p>
          現在時刻：
          {now.toLocaleTimeString("ja-JP", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      )}

      {/* 天気・気温 */}
      {weather ? (
        <p>
          天気：{weather.weather}　
          気温：{weather.temperature}℃
        </p>
      ) : (
        <p>
          {weatherError ||
            (locationError
              ? "現在地を取得できないため天気を表示できません"
              : "天気を取得中...")}
        </p>
      )}

      {/* 現在地と地図 */}
      {location ? (
        <LeafletMap
          currentLocation={location}
          radius={minutes * kmPerMinute * 1000}
        />
      ) : (
        <p>{locationError || "現在地を取得中..."}</p>
      )}

      <section className="sheet">
        <TransportSelector
          value={transport}
          onChange={(v) => update({ transport: v })}
        />

        <label className="range">
          <span>
            片道 <b>{minutes}分</b>まで
            （目安 約{(minutes * kmPerMinute).toFixed(1)}km）
          </span>

          <input
            type="range"
            min={5}
            max={40}
            step={5}
            value={minutes}
            onChange={(e) =>
              update({ minutes: Number(e.target.value) })
            }
          />
        </label>

        {/* 開始時刻・終了時刻の入力 */}
        <div className="steppers">
          <TimeSelector
            label="はじまり"
            value={start}
            min={24}
            max={end - 1}
            onChange={(v) => update({ start: v })}
          />

          <TimeSelector
            label="おわり"
            value={end}
            min={start + 1}
            max={48}
            onChange={(v) => update({ end: v })}
          />
        </div>

        {/* プランに使える時間 */}
        <p>
          プランの時間：
          {Math.floor(planMinutes / 60)}時間
          {planMinutes % 60}分
        </p>

        {/* 現在時刻から終了時刻までの残り時間 */}
        {now && (
          <p>
            終了時刻まで残り：
            {Math.floor(remainingMinutes / 60)}時間
            {remainingMinutes % 60}分
          </p>
        )}

        <Link href="/plans" className="button-main">
          プランを作る
        </Link>
      </section>
    </main>
  );
}