"use client";

import type { Step } from "@/lib/types";

type Props = { steps: Step[]; selected: number; onSelect: (i: number) => void; moveLabel: string };

export default function Timeline({ steps, selected, onSelect, moveLabel }: Props) {
  return (
    <div className="timeline">
      {steps.map((s, i) => (
        <button key={i} type="button" aria-pressed={selected === i} onClick={() => onSelect(i)}>
          <time>{s.time}</time>
          <span>{s.text}</span>
          {s.move && <small>{moveLabel}</small>}
        </button>
      ))}
    </div>
  );
}
