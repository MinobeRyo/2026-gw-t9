"use client";

import Link from "next/link";
import { useState } from "react";

// 見た目だけの仮プレーヤー。YouTube 埋め込みでは動画を隠せないので、
// 実装時はレコードの位置に小さな動画を置く。
export default function MiniPlayer({ href }: { href: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="player">
      <Link href={href} className="player-main" aria-label="プレイリストを開く">
        <span className="record" aria-hidden="true" />
        <div>
          踊り子
          <small>Vaundy　2 / 8曲</small>
        </div>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d3cbc2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 15l6-6 6 6" />
        </svg>
      </Link>
      <button type="button" aria-label={playing ? "一時停止" : "再生"} onClick={() => setPlaying(!playing)}>
        {playing ? "❚❚" : "▶"}
      </button>
    </div>
  );
}
