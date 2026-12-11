"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useConditions } from "@/components/ConditionsContext";
import MiniPlayer from "@/components/MiniPlayer";
import PaperSheet from "@/components/PaperSheet";
import PlanMap from "@/components/PlanMap";
import Timeline from "@/components/Timeline";
import { rankPlans } from "@/lib/plans";

const MOVE = { walk: "徒歩", bike: "自転車", car: "車" };

export default function PlanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { conditions } = useConditions();
  const plan = rankPlans(conditions).find((p) => p.id === id);
  const [selected, setSelected] = useState(0);

  if (!plan) {
    return (
      <main className="screen paper-screen">
        <p>このプランは見つかりません。</p>
        <Link href="/plans" className="back">← 紙を選び直す</Link>
      </main>
    );
  }

  return (
    <main className="screen paper-screen">
      <Link href="/plans" className="back">← 紙を選び直す</Link>
      <PaperSheet>
        <article className="paper compact">
          <h1>{plan.title}</h1>
          <figure className="photo">
            <PlanMap selected={plan.steps[selected].place} showBath={plan.steps.some((s) => s.place === "bath")} />
            <figcaption>{plan.steps[selected].place === "bath" ? "温泉" : "家"}</figcaption>
          </figure>
          <Timeline steps={plan.steps} selected={selected} onSelect={setSelected} moveLabel={`${MOVE[conditions.transport]}で移動`} />
        </article>
      </PaperSheet>
      <MiniPlayer />
    </main>
  );
}
