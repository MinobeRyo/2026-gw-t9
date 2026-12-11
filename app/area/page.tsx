"use client";

import Link from "next/link";
import { useConditions } from "@/components/ConditionsContext";
import { AreaMap } from "@/components/PlanMap";
import TimeSelector from "@/components/TimeSelector";
import TransportSelector from "@/components/TransportSelector";

// 目安の速さ（km/分）と、地図の輪の大きさの係数。距離は API 連携までの仮の値。
const SPEED = { walk: [0.08, 1.6], bike: [0.25, 2.4], car: [0.4, 3.2] } as const;

export default function AreaPage() {
  const { conditions, update } = useConditions();
  const { transport, minutes, start, end } = conditions;
  const [kmPerMinute, scale] = SPEED[transport];

  return (
    <main className="screen">
      <header className="row">
        <Link href="/" className="back">← 雲に戻る</Link>
        <h1>どこまで行く？</h1>
      </header>
      <AreaMap radius={Math.min(160, 20 + minutes * scale)} />
      <section className="sheet">
        <TransportSelector value={transport} onChange={(v) => update({ transport: v })} />
        <label className="range">
          <span>片道 <b>{minutes}分</b>まで（目安 約{(minutes * kmPerMinute).toFixed(1)}km）</span>
          <input type="range" min={5} max={40} step={5} value={minutes} onChange={(e) => update({ minutes: Number(e.target.value) })} />
        </label>
        <div className="steppers">
          <TimeSelector label="はじまり" value={start} min={24} max={end - 1} onChange={(v) => update({ start: v })} />
          <TimeSelector label="おわり" value={end} min={start + 1} max={48} onChange={(v) => update({ end: v })} />
        </div>
        <Link href="/plans" className="button-main">プランを作る</Link>
      </section>
    </main>
  );
}
