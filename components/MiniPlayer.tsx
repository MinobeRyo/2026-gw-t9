"use client";

import { useState } from "react";

// 見た目だけの仮プレーヤー。YouTube 埋め込みでは動画を隠せないので、
// 実装時はレコードの位置に小さな動画を置く。
export default function MiniPlayer() {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="player">
      <span className="record" aria-hidden="true" />
      <div>
        踊り子
        <small>Vaundy　2 / 8曲</small>
      </div>
      <button type="button" aria-label={playing ? "一時停止" : "再生"} onClick={() => setPlaying(!playing)}>
        {playing ? "❚❚" : "▶"}
      </button>
    </div>
  );
}
