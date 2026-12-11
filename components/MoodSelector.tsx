"use client";

import { useEffect, useRef, useState } from "react";
import { CloudCover, useCloudCover } from "./CloudCover";
import { useConditions } from "./ConditionsContext";
import { WORDS } from "@/lib/words";

// left(%), top(px), width(%), height(px)
const SLOTS = [
  [6, 0, 36, 78], [56, 6, 38, 82], [27, 90, 46, 86], [3, 182, 34, 74],
  [58, 186, 37, 78], [33, 260, 34, 72], [3, 330, 37, 70], [60, 324, 36, 74],
];

function pickFree(exclude: string[], count: number) {
  return WORDS.filter((w) => !exclude.includes(w))
    .sort(() => Math.random() - 0.5)
    .slice(0, count);
}

export default function MoodSelector() {
  const { conditions, update } = useConditions();
  const { jar } = conditions;
  const [shown, setShown] = useState(() => WORDS.filter((w) => !jar.includes(w)).slice(0, 8));
  const [leaving, setLeaving] = useState<string[]>([]);
  const timers = useRef<number[]>([]);
  const cover = useCloudCover();
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const take = (word: string) => {
    if (leaving.includes(word) || cover.covered) return;
    setLeaving((l) => [...l, word]);
    update((c) => ({ jar: [...c.jar, word] }));
    timers.current.push(
      window.setTimeout(() => {
        // 拾った雲は消えて、同じ場所に新しい言葉が湧く
        setShown((s) => {
          const next = pickFree([...s, ...jar, word], 1)[0] ?? "";
          return s.map((w) => (w === word ? next : w));
        });
        setLeaving((l) => l.filter((w) => w !== word));
      }, 450),
    );
  };

  const reroll = () =>
    cover.run(() =>
      setShown((s) => {
        const next = pickFree([...s, ...jar], 8);
        const rest = s.filter((w) => w && !jar.includes(w));
        return [...next, ...rest].slice(0, 8);
      }),
    );

  return (
    <>
      <div className="sky">
        {SLOTS.map(([left, top, width, height], i) => {
          const word = shown[i];
          if (!word) return null;
          return (
            <button
              key={`${i}-${word}`}
              type="button"
              className={`cloud${leaving.includes(word) ? " is-leaving" : ""}`}
              style={{
                left: `${left}%`,
                top,
                width: `${width}%`,
                height,
                fontSize: word.length > 5 ? 13 : 18,
                animationDuration: `${5 + (i % 4)}s`,
                animationDelay: `${-i * 0.7}s`,
              }}
              onClick={() => take(word)}
            >
              {word}
            </button>
          );
        })}
      </div>

      <button type="button" className="button-ghost reroll" onClick={reroll} disabled={cover.covered}>
        ↻ リロール
      </button>

      <div className="jar-lid" />
      <div className="jar">
        {jar.length === 0 && <p>瓶はまだ空です</p>}
        {jar.map((word) => (
          <button
            key={word}
            type="button"
            className="drop"
            aria-label={`${word}を瓶から出す`}
            onClick={() => update((c) => ({ jar: c.jar.filter((w) => w !== word) }))}
          >
            {word}
          </button>
        ))}
      </div>

      <CloudCover covered={cover.covered} />
    </>
  );
}
