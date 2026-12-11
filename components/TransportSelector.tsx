"use client";

import type { Transport } from "@/lib/types";

const OPTIONS: [Transport, string][] = [["walk", "徒歩"], ["bike", "自転車"], ["car", "車"]];

export default function TransportSelector({ value, onChange }: { value: Transport; onChange: (v: Transport) => void }) {
  return (
    <div className="segment">
      {OPTIONS.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {label}
        </button>
      ))}
    </div>
  );
}
