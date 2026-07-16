import { useEffect, useLayoutEffect, useMemo, useState, useCallback } from "react";
import { X, ArrowLeft, ArrowRight, Sparkles } from "lucide-react";

/**
 * GuidedTour - a zero-dependency spotlight product tour.
 * Highlights elements by [data-tour="key"] and shows a themed popover.
 *
 * Props:
 *   run      : boolean - whether the tour is active
 *   steps    : [{ selector, title, body, placement? }]
 *   onClose  : () => void  (called on finish or skip)
 */
export default function GuidedTour({ run, steps = [], onClose }) {
  const [idx, setIdx] = useState(0);
  const [rect, setRect] = useState(null);
  const [tick, setTick] = useState(0); // force re-measure on resize/scroll

  const step = steps[idx];

  // Reset to first step whenever the tour (re)starts.
  useEffect(() => {
    if (run) setIdx(0);
  }, [run]);

  // Measure the target element (and keep it fresh on resize/scroll).
  useLayoutEffect(() => {
    if (!run || !step) return;
    const el = document.querySelector(step.selector);
    if (!el) {
      setRect(null);
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    const measure = () => {
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    measure();
    const id = setTimeout(measure, 250); // after scroll settles
    return () => clearTimeout(id);
  }, [run, step, idx, tick]);

  useEffect(() => {
    if (!run) return;
    const onChange = () => setTick((t) => t + 1);
    window.addEventListener("resize", onChange);
    window.addEventListener("scroll", onChange, true);
    return () => {
      window.removeEventListener("resize", onChange);
      window.removeEventListener("scroll", onChange, true);
    };
  }, [run]);

  const finish = useCallback(() => {
    setIdx(0);
    onClose && onClose();
  }, [onClose]);

  const next = useCallback(() => {
    setIdx((i) => (i >= steps.length - 1 ? (finish(), i) : i + 1));
  }, [steps.length, finish]);

  const back = useCallback(() => setIdx((i) => Math.max(0, i - 1)), []);

  // Keyboard controls.
  useEffect(() => {
    if (!run) return;
    const onKey = (e) => {
      if (e.key === "Escape") finish();
      else if (e.key === "ArrowRight" || e.key === "Enter") next();
      else if (e.key === "ArrowLeft") back();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [run, next, back, finish]);

  // Compute popover position relative to the highlighted rect.
  const pop = useMemo(() => {
    const pad = 12;
    const popW = 320;
    const popH = 240;          // estimated popover height (used for clamping)
    const margin = 12;         // keep this far from every viewport edge
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;

    // Clamp any position so the whole popover stays inside the viewport.
    const clamp = (top, left, place) => ({
      top: Math.max(margin, Math.min(top, vh - popH - margin)),
      left: Math.max(margin, Math.min(left, vw - popW - margin)),
      placement: place,
    });

    if (!rect) {
      // Center (welcome / fallback when target missing).
      return clamp(vh / 2 - popH / 2, vw / 2 - popW / 2, "center");
    }

    const placement = step?.placement || "auto";
    const spaceBelow = vh - (rect.top + rect.height);
    const spaceAbove = rect.top;
    const spaceRight = vw - (rect.left + rect.width);

    // Prefer the requested placement, but fall back if it clearly won't fit.
    if (placement === "right" || (placement === "auto" && spaceRight > popW + 24)) {
      return clamp(rect.top, rect.left + rect.width + pad, "right");
    }
    if (placement === "top" && spaceAbove > popH + pad) {
      return clamp(rect.top - popH - pad, rect.left, "top");
    }
    if (placement === "bottom" && spaceBelow > popH + pad) {
      return clamp(rect.top + rect.height + pad, rect.left, "bottom");
    }
    // Auto / fallback: put it wherever there's the most room (below, else above).
    if (spaceBelow >= popH + pad || spaceBelow >= spaceAbove) {
      return clamp(rect.top + rect.height + pad, rect.left, "bottom");
    }
    return clamp(rect.top - popH - pad, rect.left, "top");
  }, [rect, step]);

  if (!run || !step) return null;

  const spotlightPad = 6;
  const isLast = idx === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Dim overlay with a spotlight hole (via box-shadow) */}
      {rect ? (
        <div
          className="pointer-events-none absolute rounded-xl ring-2 ring-primary/70 transition-all duration-300"
          style={{
            top: rect.top - spotlightPad,
            left: rect.left - spotlightPad,
            width: rect.width + spotlightPad * 2,
            height: rect.height + spotlightPad * 2,
            boxShadow: "0 0 0 9999px rgba(2, 6, 23, 0.72)",
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-slate-950/72" />
      )}

      {/* Click-catcher to advance / block interaction underneath */}
      <div className="absolute inset-0" onClick={next} />

      {/* Popover */}
      <div
        className="absolute w-80 rounded-2xl border border-border bg-popover p-4 shadow-2xl animate-in fade-in zoom-in-95 duration-200"
        style={{ top: pop.top, left: pop.left }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary ring-1 ring-primary/15">
            <Sparkles className="h-3 w-3" />
            Step {idx + 1} of {steps.length}
          </span>
          <button
            onClick={finish}
            title="Skip tour"
            className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="text-sm font-semibold text-popover-foreground">{step.title}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{step.body}</p>

        {/* Progress dots */}
        <div className="mt-3 flex items-center gap-1.5">
          {steps.map((_, i) => (
            <span
              key={i}
              className={
                "h-1.5 rounded-full transition-all " +
                (i === idx ? "w-5 bg-primary" : "w-1.5 bg-border")
              }
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button
            onClick={finish}
            className="text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Skip
          </button>
          <div className="flex items-center gap-2">
            {idx > 0 && (
              <button
                onClick={back}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:bg-accent"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
            <button
              onClick={next}
              className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-[12px] font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-95"
            >
              {isLast ? "Finish" : "Next"}
              {!isLast && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
