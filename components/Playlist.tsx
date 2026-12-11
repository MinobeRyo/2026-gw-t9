"use client";

import Link from "next/link";
import { useState } from "react";

// 曲は仮のデータ。追加はこの画面の中だけで、YouTube 検索には未接続。
const INITIAL: [string, string][] = [
  ["踊り子", "Vaundy"], ["怪獣の花唄", "Vaundy"], ["東京フラッシュ", "Vaundy"], ["花占い", "Vaundy"],
  ["不可幸力", "Vaundy"], ["裸の勇者", "Vaundy"], ["再生", "Vaundy"], ["灯火", "Vaundy"],
];

export default function Playlist({ backHref }: { backHref: string }) {
  const [tracks, setTracks] = useState(INITIAL);
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [draft, setDraft] = useState("");
  const now = tracks[current] ?? ["", ""];

  const remove = (i: number) => {
    const next = tracks.filter((_, k) => k !== i);
    setTracks(next);
    setCurrent(i < current ? current - 1 : Math.min(current, Math.max(next.length - 1, 0)));
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setTracks([...tracks, [text, ""]]);
    setDraft("");
  };

  return (
    <section className="playlist" aria-label="プレイリスト">
      <Link href={backHref} className="handle" aria-label="プレイリストを閉じる">
        <span />
      </Link>
      <div className="now">
        <span className="record" aria-hidden="true" />
        <div>
          <strong>{now[0]}</strong>
          <small>{now[1]}</small>
        </div>
        <button type="button" aria-label={playing ? "一時停止" : "再生"} onClick={() => setPlaying(!playing)}>
          {playing ? "❚❚" : "▶"}
        </button>
      </div>
      <div className="progress" aria-hidden="true"><b /></div>
      <p className="count">{tracks.length}曲</p>
      <ul className="tracks">
        {tracks.map(([title, artist], i) => (
          <li key={`${title}-${i}`} className={i === current ? "current" : undefined}>
            <button type="button" className="pick" aria-label={`${title}を再生`} onClick={() => { setCurrent(i); setPlaying(true); }}>
              <span className="mark">{i === current ? "♪" : i + 1}</span>
              <span className="names"><b>{title}</b><small>{artist}</small></span>
            </button>
            <button type="button" className="remove" aria-label={`${title}を削除`} onClick={() => remove(i)}>×</button>
          </li>
        ))}
      </ul>
      <form className="add" onSubmit={add}>
        <label style={{ flex: 1, display: "flex" }}>
          <span className="sr-only">曲名またはアーティスト</span>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="曲名またはアーティスト" />
        </label>
        <button type="submit">追加</button>
      </form>
    </section>
  );
}
