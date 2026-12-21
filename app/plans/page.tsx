"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CloudCover, useCloudCover } from "@/components/CloudCover";
import { useConditions } from "@/components/ConditionsContext";
import PlanCard from "@/components/PlanCard";
import type { Plan } from "@/lib/types";
import { fetchPlansFromApi, loadGeneratedPlans, rankPlans } from "@/lib/plans";

export default function PlansPage() {
  const { conditions } = useConditions();
  const [plans, setPlans] = useState<Plan[]>(() => loadGeneratedPlans() ?? rankPlans(conditions));
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const cover = useCloudCover();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchPlansFromApi(conditions)
      .then((generated) => {
        if (!cancelled && generated.length > 0) {
          setPlans(generated);
          setIndex(0);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPlans(rankPlans(conditions));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [conditions]);

  const plan = plans[index] ?? plans[0];

  return (
    <main className="screen paper-screen">
      <Link href="/area" className="back">← 条件を変える</Link>
      {loading && <p className="note">今夜のプランを組み立て中…</p>}
      <PlanCard plan={plan} />
      <Link href={`/plans/${plan.id}`} className="button-main">この紙にする</Link>
      <button
        type="button"
        className="button-ghost"
        disabled={cover.covered || loading}
        onClick={() => cover.run(() => setIndex((i) => (i + 1) % plans.length))}
      >
        ↻ リロール
      </button>
      <CloudCover covered={cover.covered} />
    </main>
  );
}
