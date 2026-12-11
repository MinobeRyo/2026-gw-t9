"use client";

import { formatTime } from "@/lib/plans";

type Props = { label: string; value: number; min: number; max: number; onChange: (v: number) => void };

export default function TimeSelector({ label, value, min, max, onChange }: Props) {
  const set = (v: number) => onChange(Math.max(min, Math.min(max, v)));
  return (
    <div className="stepper">
      <span>{label}</span>
      <button type="button" aria-label={`${label}を遅くする`} onClick={() => set(value + 1)}>▲</button>
      <b>{formatTime(value)}</b>
      <button type="button" aria-label={`${label}を早くする`} onClick={() => set(value - 1)}>▼</button>
    </div>
  );
}
