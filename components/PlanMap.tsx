// 仮の地図（絵）。Leaflet を入れるときにこの中身を差し替える。
import type { Place } from "@/lib/types";

export function AreaMap({ radius }: { radius: number }) {
  return (
    <svg className="area-map" role="img" aria-label="現在地を中心にした行ける範囲" viewBox="0 0 390 340" preserveAspectRatio="xMidYMid slice">
      <path d="M0 80L390 56M0 250L390 268M96 0L72 340M290 0L318 340M0 170L390 160" stroke="#f6f2e9" strokeWidth="12" fill="none" />
      <circle cx="195" cy="170" r={radius} fill="#a08566" fillOpacity="0.22" stroke="#6b5138" strokeWidth="3" />
      <circle cx="195" cy="170" r="9" fill="#35302a" stroke="#f6f2e9" strokeWidth="3" />
    </svg>
  );
}

export default function PlanMap({ selected, showBath }: { selected: Place; showBath: boolean }) {
  const [x, y] = selected === "bath" ? [236, 54] : [68, 172];
  return (
    <svg className="plan-map" role="img" aria-label={`手描き風の地図：${selected === "bath" ? "温泉" : "家"}`} viewBox="0 0 306 220">
      <path d="M0 52C80 46 190 62 306 44M0 170C100 180 200 160 306 172M70 0C78 80 60 150 66 220M236 0C228 70 246 150 238 220" fill="none" stroke="#cdb98f" strokeWidth="7" strokeLinecap="round" />
      {showBath && (
        <>
          <path d="M68 172C70 140 66 126 90 122C150 118 190 128 232 112C240 90 232 66 236 54" fill="none" stroke="#b5452a" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
          <circle cx="236" cy="54" r="7" fill="#35302a" />
          <text x="250" y="34" fontSize="13" fill="#35302a">湯</text>
        </>
      )}
      <circle cx="68" cy="172" r="7" fill="#35302a" />
      <text x="82" y="196" fontSize="13" fill="#35302a">家</text>
      <circle cx={x} cy={y} r="17" fill="none" stroke="#b5452a" strokeWidth="3" />
    </svg>
  );
}
