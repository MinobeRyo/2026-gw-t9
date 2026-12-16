import type { Plan } from "@/lib/types";
import { useConditions } from "./ConditionsContext";
import PaperSheet from "./PaperSheet";
import Timeline from "./Timeline";

const MOVE = { walk: "徒歩", bike: "自転車", car: "車" };

export default function PlanCard({ plan }: { plan: Plan }) {
  const { conditions } = useConditions();
  return (
    <PaperSheet tilted tape>
      <article className="paper">
        <h1 className="sr-only">{plan.title.replace(" ", "")}</h1>
        <Timeline steps={plan.steps} moveLabel={`${MOVE[conditions.transport]}で移動`} />
      </article>
    </PaperSheet>
  );
}
