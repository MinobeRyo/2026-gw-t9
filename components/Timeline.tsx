"use client";

import type { Step } from "@/lib/types";

// onSelect を渡すと予定を選べるようになる。渡さなければ表示だけ
type Props = { steps: Step[]; selected?: number; onSelect?: (i: number) => void; moveLabel: string };

export default function Timeline({ steps, selected, onSelect, moveLabel }: Props) {
  return (
    <ol className="timeline">
      {steps.map((s, i) => {
        const row = (
          <>
            <time>{s.time}</time>
            <i className="dot" aria-hidden="true" />
            <span>{s.text}</span>
          </>
        );
        return (
        <li key={i}>
          {onSelect ? (
            <button type="button" className="step" aria-pressed={selected === i} onClick={() => onSelect(i)}>{row}</button>
          ) : (
            <div className="step">{row}</div>
          )}
          {/* 次の予定への矢印。移動がある場合は手段も添える */}
          {(i < steps.length - 1 || s.move) && (
            <div className="arrow">
              <span aria-hidden="true">↓</span>
              {s.move && <small>{moveLabel}</small>}
            </div>
          )}
        </li>
        );
      })}
    </ol>
  );
}
