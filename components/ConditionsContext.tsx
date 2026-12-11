"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { Conditions } from "@/lib/types";

const KEY = "konya-conditions";
const initial: Conditions = { jar: [], transport: "walk", minutes: 15, start: 37, end: 46 };

type Value = {
  conditions: Conditions;
  update: (patch: Partial<Conditions> | ((c: Conditions) => Partial<Conditions>)) => void;
};

const Context = createContext<Value | null>(null);

export function ConditionsProvider({ children }: { children: React.ReactNode }) {
  const [conditions, setConditions] = useState(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) setConditions({ ...initial, ...JSON.parse(saved) });
    } catch {
      // 保存できない環境では初期値のまま使う
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(conditions));
    } catch {}
  }, [conditions, ready]);

  const update: Value["update"] = (patch) =>
    setConditions((c) => ({ ...c, ...(typeof patch === "function" ? patch(c) : patch) }));

  return <Context.Provider value={{ conditions, update }}>{ready ? children : null}</Context.Provider>;
}

export function useConditions() {
  const value = useContext(Context);
  if (!value) throw new Error("ConditionsProvider がありません");
  return value;
}
