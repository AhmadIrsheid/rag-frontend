import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

const REASONS = ["Inaccurate", "Irrelevant", "Too long", "Missing citation", "Offensive"];

/**
 * FeedbackModal Component
 * Reusable modal for "Thumbs Down" feedback: predefined reason chips + free-text comment.
 *
 * @param {Object}   props
 * @param {boolean}  props.open      - Whether the modal is visible
 * @param {Function} props.onClose   - Called when the modal is dismissed
 * @param {Function} props.onSubmit  - Called with { reasons, comment } on submit
 */
export default function FeedbackModal({ open, onClose, onSubmit }) {
  const [selected, setSelected] = useState([]);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setSelected([]);
      setComment("");
      setSubmitting(false);
    }
  }, [open]);

  if (!open) return null;

  const toggleReason = (reason) => {
    setSelected((prev) =>
      prev.includes(reason) ? prev.filter((r) => r !== reason) : [...prev, reason]
    );
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmit({ reasons: selected, comment: comment.trim() });
      onClose();
    } catch (e) {
      console.error("Failed to submit feedback", e);
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">Help us improve</h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4">
          <p className="text-sm text-slate-600">What went wrong with this response?</p>

          <div className="mt-3 flex flex-wrap gap-2">
            {REASONS.map((reason) => {
              const active = selected.includes(reason);
              return (
                <button
                  key={reason}
                  onClick={() => toggleReason(reason)}
                  className={
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors " +
                    (active
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50")
                  }
                >
                  {reason}
                </button>
              );
            })}
          </div>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add more detail (optional)..."
            rows={3}
            className="mt-4 w-full resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border-slate-200 text-slate-600"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting}
            className="rounded-xl bg-blue-600 text-white hover:bg-blue-500"
          >
            {submitting ? "Submitting..." : "Submit feedback"}
          </Button>
        </div>
      </div>
    </div>
  );
}
