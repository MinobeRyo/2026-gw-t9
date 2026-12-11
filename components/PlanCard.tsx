import type { Plan } from "@/lib/types";
import PaperSheet from "./PaperSheet";

export default function PlanCard({ plan, number, total }: { plan: Plan; number: number; total: number }) {
  return (
    <PaperSheet tilted tape>
      <article className="paper">
        <div className="stamp" aria-hidden="true">今夜</div>
        <p className="paper-top">今夜の処方箋　No.{number}</p>
        <h1 className="split">{plan.title.replace(" ", "\n")}</h1>
        <ol>
          {plan.steps.map((s, i) => (
            <li key={i}>
              <time>{s.time}</time>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
        <div className="note">
          {plan.note}
          <p className="page-number">{number} / {total}</p>
        </div>
      </article>
    </PaperSheet>
  );
}
