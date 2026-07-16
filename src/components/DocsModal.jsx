import { useEffect, useState } from "react";
import { FileText, X, Loader2, HardDrive, Eye, Trash2 } from "lucide-react";

const API = "http://localhost:8000";

// Turn a raw filename into a human-friendly display name (kept in sync with ChatBox / PdfViewerModal).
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

export default function DocsModal({ open, onClose, onOpenPdf, onDocsChanged }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API}/api/rag/documents`);
        if (!res.ok) throw new Error("Failed to load documents");
        const data = await res.json();
        if (!cancelled) setDocs(Array.isArray(data.documents) ? data.documents : []);
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to load documents");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [open]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const fmtDate = (iso) => {
    if (!iso) return null;
    try { return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); }
    catch { return null; }
  };

  const isPdf = (name) => typeof name === "string" && /\.pdf$/i.test(name);

  const openDoc = (filename) => {
    if (!isPdf(filename) || !onOpenPdf) return;
    onClose();            // close the list first, then open the viewer (clean single-modal UX)
    onOpenPdf(filename);
  };

  const deleteDoc = async (filename) => {
    if (!window.confirm(`Delete "${humanizeFilename(filename)}" from the knowledge base?\n\nThis removes the PDF and its indexed content. This cannot be undone.`)) {
      return;
    }
    setDeleting(filename);
    const prev = docs;
    setDocs((d) => d.filter((x) => x.filename !== filename)); // optimistic
    try {
      const res = await fetch(`${API}/api/rag/documents/${encodeURIComponent(filename)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      if (onDocsChanged) onDocsChanged();
    } catch (e) {
      console.error("Failed to delete document", e);
      setDocs(prev); // rollback
      setError("Failed to delete document. Please try again.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-border bg-popover shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent ring-1 ring-primary/15">
              <HardDrive className="h-4.5 w-4.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-popover-foreground">Ingested Documents</h2>
              <p className="text-xs text-muted-foreground">Shared knowledge base \u00b7 click a file to view</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-5 py-4">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">Loading documents...</span>
            </div>
          )}

          {!loading && error && (
            <p className="py-8 text-center text-sm text-red-500">{error}</p>
          )}

          {!loading && !error && docs.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent ring-1 ring-primary/15">
                <FileText className="h-5 w-5 text-primary" />
              </div>
              <p className="mt-3 text-sm font-medium text-foreground">No documents yet</p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Upload a PDF from the composer to add it to the shared knowledge base.
              </p>
            </div>
          )}

          {!loading && !error && docs.length > 0 && (
            <ul className="space-y-2">
              {docs.map((d, i) => {
                const openable = isPdf(d.filename);
                return (
                  <li
                    key={i}
                    onClick={() => openDoc(d.filename)}
                    className={
                      "group flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors " +
                      (openable ? "cursor-pointer hover:border-primary/40 hover:bg-accent/40" : "")
                    }
                    title={openable ? "Open PDF" : d.filename}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent ring-1 ring-primary/10">
                      <FileText className="h-4.5 w-4.5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground" title={d.filename}>
                        {humanizeFilename(d.filename)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {d.size_kb != null ? `${d.size_kb} KB` : ""}
                        {d.size_kb != null && fmtDate(d.modified) ? " \u00b7 " : ""}
                        {fmtDate(d.modified) || ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      {openable && (
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground opacity-0 transition-all group-hover:opacity-100 group-hover:text-primary">
                          <Eye className="h-4 w-4" />
                        </span>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteDoc(d.filename);
                        }}
                        disabled={deleting === d.filename}
                        title="Delete document"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground opacity-0 transition-all hover:bg-red-500/10 hover:text-red-500 group-hover:opacity-100 disabled:opacity-100"
                      >
                        {deleting === d.filename ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-border px-5 py-3 text-right">
          <span className="text-[11px] text-muted-foreground">
            {docs.length} document{docs.length === 1 ? "" : "s"} in knowledge base
          </span>
        </div>
      </div>
    </div>
  );
}
