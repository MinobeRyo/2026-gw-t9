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
      {Array.from({ length: 24 }, (_, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const size = 190 + (i % 3) * 30;
        return (
          <div
            key={i}
            className="puff"
            style={{
              left: `${col * 30 - 20 + (row % 2) * 8}%`,
              top: `${row * 19 - 10}%`,
              width: size,
              height: size,
              transitionDelay: `${((i * 7) % 12) * 18}ms`,
            }}
          />
        );
      })}
    </div>
  );
}
