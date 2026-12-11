import type { Plan } from "@/lib/types";
import PaperSheet from "./PaperSheet";

export default function PlanCard({ plan }: { plan: Plan }) {
  return (
    <PaperSheet tilted tape>
      <article className="paper">
        <h1 className="sr-only">{plan.title.replace(" ", "")}</h1>
        <ol>
          {plan.steps.map((s, i) => (
            <li key={i}>
              <time>{s.time}</time>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
      </article>
    </PaperSheet>
  );
}
