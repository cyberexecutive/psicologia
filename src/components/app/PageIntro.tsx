import type { ReactNode } from "react";

interface PageIntroProps {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}

export function PageIntro({ eyebrow, title, description, actions }: PageIntroProps) {
  return (
    <section
      className="glass-surface rounded-[30px] px-6 py-8 md:px-10 md:py-10"
      style={{ marginTop: 8 }}
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <span className="eyebrow-pill">{eyebrow}</span>
          <h1
            className="m-0 font-bold"
            style={{ fontSize: "clamp(1.75rem, 3vw, 2.5rem)", lineHeight: 1.15 }}
          >
            {title}
          </h1>
          <p className="m-0 text-[0.98rem]" style={{ color: "var(--cafe-muted)" }}>
            {description}
          </p>
        </div>
        {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
      </div>
    </section>
  );
}
