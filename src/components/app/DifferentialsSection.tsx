import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Brain,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Heart,
  ShieldCheck,
  X,
} from "lucide-react";
import { DIFFERENTIALS, type DifferentialItem } from "@/lib/brand";

function DifferentialIcon({ icon, size = 22 }: { icon: DifferentialItem["icon"]; size?: number }) {
  switch (icon) {
    case "brain":
      return <Brain size={size} />;
    case "compass":
      return <Compass size={size} />;
    case "shield":
      return <ShieldCheck size={size} />;
    case "heart":
      return <Heart size={size} />;
  }
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

interface DifferentialsSectionProps {
  items?: DifferentialItem[];
}

export function DifferentialsSection({ items = DIFFERENTIALS }: DifferentialsSectionProps) {
  const [activeItem, setActiveItem] = useState<DifferentialItem | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const modalPanelRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const closeModal = useCallback(() => {
    setActiveItem(null);
  }, []);

  const openModal = (item: DifferentialItem, buttonEl: HTMLButtonElement) => {
    triggerRef.current = buttonEl;
    setActiveItem(item);
  };

  // Scroll lock with scrollbar compensation, ESC handling, focus trap & restoration
  useEffect(() => {
    if (!activeItem) return;

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    // Move initial focus inside dialog
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
        return;
      }

      if (event.key === "Tab" && modalPanelRef.current) {
        const focusables = Array.from(
          modalPanelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => {
          if (el.hasAttribute("disabled") || el.getAttribute("aria-hidden") === "true") {
            return false;
          }
          const style = window.getComputedStyle(el);
          return style.display !== "none" && style.visibility !== "hidden";
        });

        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!first || !last) return;

        if (event.shiftKey) {
          if (
            document.activeElement === first ||
            !modalPanelRef.current.contains(document.activeElement)
          ) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !modalPanelRef.current.contains(document.activeElement)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      triggerRef.current?.focus();
    };
  }, [activeItem, closeModal]);

  const titleId = activeItem ? `diff-modal-title-${activeItem.id}` : undefined;
  const descId = activeItem ? `diff-modal-desc-${activeItem.id}` : undefined;

  return (
    <section className="section-block" aria-label="Diferenciais do atendimento clínico">
      <div className="differentials-grid">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="differential-card"
            onClick={(event) => openModal(item, event.currentTarget)}
            aria-haspopup="dialog"
          >
            <div>
              <div className="mb-4 flex items-center justify-between">
                <span className="differential-icon-box" aria-hidden="true">
                  <DifferentialIcon icon={item.icon} />
                </span>
                <span className="differential-arrow" aria-hidden="true">
                  <ArrowUpRight size={16} />
                </span>
              </div>
              <h2 className="m-0 mb-2 text-[1.06rem] font-bold">{item.title}</h2>
              <p className="m-0 text-sm leading-relaxed" style={{ color: "var(--cafe-muted)" }}>
                {item.summary}
              </p>
            </div>

            <div
              className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--bordeaux)" }}
            >
              <span>Saiba mais</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </div>
          </button>
        ))}
      </div>

      {activeItem && typeof document !== "undefined"
        ? createPortal(
            <div
              className="glass-modal-backdrop"
              data-testid="differential-modal-backdrop"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                  closeModal();
                }
              }}
            >
              <div
                ref={modalPanelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descId}
                className="glass-modal-panel"
              >
                <div className="glass-modal-header">
                  <div className="flex items-start gap-3.5">
                    <span className="differential-icon-box" aria-hidden="true">
                      <DifferentialIcon icon={activeItem.icon} size={22} />
                    </span>
                    <div>
                      <span
                        className="font-display text-[0.72rem] font-bold uppercase tracking-[0.12em]"
                        style={{ color: "var(--bronze)" }}
                      >
                        {activeItem.eyebrow}
                      </span>
                      <h2 id={titleId} className="m-0 mt-1 text-xl font-bold leading-snug">
                        {activeItem.modalTitle}
                      </h2>
                    </div>
                  </div>
                  <button
                    ref={closeButtonRef}
                    type="button"
                    className="modal-close-btn"
                    onClick={closeModal}
                    aria-label="Fechar detalhes"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div id={descId} className="glass-modal-body">
                  <div className="space-y-3">
                    {activeItem.paragraphs.map((paragraph, index) => (
                      <p
                        key={index}
                        className="m-0 text-[0.95rem] leading-relaxed"
                        style={{ color: "var(--cafe-muted)" }}
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>

                  <div className="modal-checklist-box">
                    <h3 className="m-0 mb-3 text-sm font-bold uppercase tracking-wider">
                      {activeItem.listTitle}
                    </h3>
                    <ul className="m-0 list-none space-y-2.5 p-0">
                      {activeItem.points.map((point, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-2.5 text-sm"
                          style={{ color: "var(--cafe)" }}
                        >
                          <CheckCircle2
                            size={17}
                            className="mt-0.5 shrink-0"
                            style={{ color: "var(--emerald)" }}
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <blockquote className="modal-callout m-0">
                    “{activeItem.highlightQuote}”
                  </blockquote>
                </div>

                <div className="glass-modal-footer">
                  <button type="button" className="btn-glass" onClick={closeModal}>
                    Fechar
                  </button>
                  <Link to="/agendamento" className="btn-primary" onClick={closeModal}>
                    <CalendarCheck size={17} aria-hidden="true" />
                    <span>Agendar atendimento</span>
                  </Link>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}
