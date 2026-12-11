import { useId, useState } from "react";
import { ChevronDown, ChevronUp, Quote, Star } from "lucide-react";
import { getInitials } from "@/lib/domain";
import type { Testimonial } from "@/lib/types";

interface TestimonialsSectionProps {
  testimonials: Testimonial[];
}

/**
 * Renders ONLY when real testimonials exist. Never generates fictional items.
 */
export function TestimonialsSection({ testimonials }: TestimonialsSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const gridId = useId();

  if (testimonials.length === 0) {
    return null;
  }

  const visibleItems = expanded ? testimonials : testimonials.slice(0, 4);
  const remainingCount = Math.max(0, testimonials.length - 4);

  return (
    <section className="section-block" aria-labelledby="testimonials-heading">
      <div className="section-header-row">
        <div>
          <span className="eyebrow-pill">RELATOS REAIS</span>
          <h2 id="testimonials-heading" className="mt-3 mb-1 text-2xl font-bold md:text-3xl">
            Depoimentos de quem caminha conosco
          </h2>
          <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
            Relatos autorizados de pacientes atendidos pela Psicologia Moderna.
          </p>
        </div>
      </div>

      <div id={gridId} className="cards-grid-2">
        {visibleItems.map((item) => (
          <article key={item.id} className="glass-card flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div
                  className="flex items-center gap-1"
                  aria-label={`Avaliação ${item.rating} de 5`}
                >
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      size={15}
                      fill={idx < item.rating ? "var(--gold)" : "none"}
                      style={{ color: "var(--gold)" }}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <Quote size={20} style={{ color: "var(--champagne)" }} aria-hidden="true" />
              </div>

              <p className="m-0 text-[0.95rem] leading-relaxed" style={{ color: "var(--cafe)" }}>
                “{item.quote}”
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-white/60 pt-3">
              <div className="flex items-center gap-3">
                <span
                  className="grid h-9 w-9 place-items-center rounded-full font-display text-xs font-bold"
                  style={{
                    background: "var(--bordeaux)",
                    color: "var(--crystal)",
                  }}
                >
                  {getInitials(item.author)}
                </span>
                <span className="font-display text-sm font-bold">{item.author}</span>
              </div>
              <span className="status-badge status-pendente">{item.serviceLabel}</span>
            </div>
          </article>
        ))}
      </div>

      {remainingCount > 0 ? (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            className="btn-glass"
            aria-expanded={expanded}
            aria-controls={gridId}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? (
              <>
                <ChevronUp size={16} aria-hidden="true" />
                <span>Mostrar menos depoimentos</span>
              </>
            ) : (
              <>
                <ChevronDown size={16} aria-hidden="true" />
                <span>Ver mais {remainingCount} depoimentos</span>
              </>
            )}
          </button>
        </div>
      ) : null}
    </section>
  );
}
