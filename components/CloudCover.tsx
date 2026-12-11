"use client";

import { useEffect, useRef, useState } from "react";

// 画面をモコモコで覆い、覆っている間に中身を差し替える
export function useCloudCover() {
  const [covered, setCovered] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const run = (swap: () => void) => {
    if (covered) return;
    setCovered(true);
    timers.current = [
      window.setTimeout(() => {
        swap();
        timers.current.push(window.setTimeout(() => setCovered(false), 450));
      }, 800),
    ];
  };

  return { covered, run };
}

export function CloudCover({ covered }: { covered: boolean }) {
  return (
    <div className={`cover${covered ? " is-covered" : ""}`} aria-hidden="true">
      {Array.from({ length: 9 * 9 }, (_, i) => {
        // 画面の端から端まで 9×9 で敷き詰める。大きさも画面基準なので、どの画面幅でも隙間ができない
        const col = i % 9;
        const row = Math.floor(i / 9);
        const size = 24 + (i % 3) * 3;
        return (
          <div
            key={i}
            className="puff"
            style={{
              left: `${col * 12.5 + ((i * 5) % 5) - 2 + (row % 2) * 2}%`,
              top: `${row * 12.5 + ((i * 3) % 5) - 2}%`,
              width: `${size}vmax`,
              height: `${size}vmax`,
              transitionDelay: `${((i * 7) % 12) * 18}ms`,
            }}
          />
        );
      })}
    </div>
  );
}
