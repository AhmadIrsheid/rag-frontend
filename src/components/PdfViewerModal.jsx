import { useEffect } from "react";
import { X, FileText, ExternalLink } from "lucide-react";

const API = "http://localhost:8000";

// Turn a raw filename into a human-friendly display name (kept in sync with ChatBox).
function humanizeFilename(name) {
  if (!name || typeof name !== "string") return name || "Document";
  let base = name.replace(/\.[a-z0-9]+$/i, "");
  const yearMatch = base.match(/(19|20)\d{2}/);
  const year = yearMatch ? yearMatch[0] : null;
  base = base.replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  base = base.replace(/\b(19|20)\d{2}\b(?:[\s\-]*\d+)?/g, "").trim();
  base = base.replace(/\s*[-\u2014]\s*$/, "").trim();
  const words = base.split(" ").filter(Boolean).map((w) =>
    w.length > 1 && w === w.toUpperCase() ? w : w.charAt(0).toUpperCase() + w.slice(1)
  );
  let out = words.join(" ").replace(/\s+/g, " ").trim();
  if (year) out += ` (${year})`;
  return out || name;
}

export default function PdfViewerModal({ open, filename, page, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !filename) return null;

  const pageNum = Number.isFinite(Number(page)) && Number(page) > 0 ? Number(page) : null;
  // Browser PDF viewers jump to a page via the #page=N fragment.
  const src = `${API}/api/rag/pdf/${encodeURIComponent(filename)}${pageNum ? `#page=${pageNum}` : ""}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent ring-1 ring-primary/15">
              <FileText className="h-4.5 w-4.5 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground" title={filename}>
                {humanizeFilename(filename)}
              </p>
              {pageNum && (
                <p className="text-[11px] text-muted-foreground">Jumped to page {pageNum}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <a
              href={src}
              target="_blank"
              rel="noreferrer"
              title="Open in new tab"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
            <button
              onClick={onClose}
              title="Close"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* PDF body */}
        <div className="flex-1 bg-surface-2">
          <iframe
            key={src}
            src={src}
            title={filename}
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
}
