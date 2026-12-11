import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";

interface EmptyGlassCardProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyGlassCard({ icon, title, description, action }: EmptyGlassCardProps) {
  return (
    <div className="empty-glass-card">
      <div className="empty-glass-icon" aria-hidden="true">
        {icon ?? <Sparkles size={24} />}
      </div>
      <h3 className="m-0 text-lg font-bold">{title}</h3>
      <p className="m-0 max-w-md text-sm" style={{ color: "var(--cafe-muted)" }}>
        {description}
      </p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
