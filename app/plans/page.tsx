"use client";

import Link from "next/link";
import { useState } from "react";
import { CloudCover, useCloudCover } from "@/components/CloudCover";
import { useConditions } from "@/components/ConditionsContext";
import PlanCard from "@/components/PlanCard";
import { rankPlans } from "@/lib/plans";

export default function PlansPage() {
  const { conditions } = useConditions();
  const plans = rankPlans(conditions);
  const [index, setIndex] = useState(0);
  const cover = useCloudCover();
  const plan = plans[index];

  return (
    <main className="screen paper-screen">
      <Link href="/area" className="back">← 条件を変える</Link>
      <PlanCard plan={plan} number={index + 1} total={plans.length} />
      <Link href={`/plans/${plan.id}`} className="button-main square">この紙にする</Link>
      <button type="button" className="button-ghost" disabled={cover.covered} onClick={() => cover.run(() => setIndex((i) => (i + 1) % plans.length))}>
        ↻ リロール
      </button>
      <CloudCover covered={cover.covered} />
    </main>
  );
}
