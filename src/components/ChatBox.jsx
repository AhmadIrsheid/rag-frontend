import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  Bot, User, FileText, Sparkles,
  ThumbsUp, ThumbsDown, RefreshCw, Copy, Check, ChevronDown,
} from "lucide-react";


function EmptyState() {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-6">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent ring-1 ring-primary/20 shadow-sm">
        <Sparkles className="h-6 w-6 text-primary" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-foreground">Ask anything about your documents</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        Upload a PDF and query it in natural language. Answers include citations from the source material.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {["Summarize this document", "What are the key controls?", "List the main requirements"].map((s) => (
          <span key={s} className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground shadow-sm">
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

function SystemMessage({ text }) {
  return (
    <div className="flex justify-center animate-in fade-in duration-300">
      <div className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-xs text-muted-foreground shadow-sm">
        <FileText className="h-3.5 w-3.5" />
        {text}
      </div>
    </div>
  );
}

function UserMessage({ text }) {
  return (
    <div className="flex items-start justify-end gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-sm text-primary-foreground shadow-md">
        {text}
      </div>
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground shadow-sm">
        <User className="h-4 w-4" />
      </div>
    </div>
  );
}

// Turn a raw filename into a human-friendly display name.
function humanizeFilename(name) {
  if (!name || typeof name !== "string") return name || "Document";
  let base = name.replace(/\.[a-z0-9]+$/i, "");            // drop extension
  const yearMatch = base.match(/(19|20)\d{2}/);            // capture a year
  const year = yearMatch ? yearMatch[0] : null;
  base = base.replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  base = base.replace(/\b(19|20)\d{2}\b(?:[\s\-]*\d+)?/g, "").trim(); // remove trailing year/version noise
  base = base.replace(/\s*[-\u2014]\s*$/, "").trim();
  const words = base.split(" ").filter(Boolean).map((w) =>
    w.length > 1 && w === w.toUpperCase() ? w : w.charAt(0).toUpperCase() + w.slice(1)
  );
  let out = words.join(" ").replace(/\s+/g, " ").trim();
  if (year) out += ` (${year})`;
  return out || name;
}

function normalizeCitation(c, i) {
  if (typeof c === "string") {
    return { index: i + 1, source: c, page: null, snippet: null, raw: c };
  }
  return {
    index: c.index ?? i + 1,
    source: c.source || `Source ${i + 1}`,
    page: c.page ?? null,
    snippet: c.snippet || null,
    raw: c,
  };
}

// Only PDFs can be opened in the viewer.
function isOpenable(cite) {
  return !!(cite && typeof cite.source === "string" && /\.pdf$/i.test(cite.source));
}

function InlineCitation({ cite, onOpenCitation }) {
  const [open, setOpen] = useState(false);
  if (!cite) return null;
  const openable = isOpenable(cite);

  return (
    <span
      className="relative inline-block align-baseline"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <sup
        onClick={(e) => {
          if (!openable) return;
          e.stopPropagation();
          onOpenCitation && onOpenCitation(cite);
        }}
        className={
          "mx-0.5 inline-flex min-w-5 items-center justify-center rounded-md bg-accent px-1.5 py-0.5 text-[11px] font-semibold text-primary shadow-sm ring-1 ring-primary/10 transition-colors hover:bg-primary hover:text-primary-foreground " +
          (openable ? "cursor-pointer" : "")
        }
        title={openable ? "Open source PDF" : undefined}
      >
        {cite.index}
      </sup>
      {open && (
        <span className="absolute bottom-full left-1/2 z-20 mb-2 w-80 -translate-x-1/2 rounded-xl border border-border bg-popover p-3 text-left shadow-xl">
          <span className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-popover-foreground">
            <FileText className="h-3.5 w-3.5 text-primary" />
            <span title={cite.source}>{humanizeFilename(cite.source)}</span>
            {cite.page != null && <span className="text-muted-foreground">(Page {cite.page})</span>}
          </span>
          <span className="block text-[11px] leading-relaxed text-muted-foreground">
            {cite.snippet ? cite.snippet : "No preview available."}
          </span>
          {openable && (
            <span className="mt-1.5 block text-[10px] font-medium text-primary">Click to open PDF \u2192</span>
          )}
        </span>
      )}
    </span>
  );
}

function AnswerWithCitations({ text, citations, onOpenCitation }) {
  const cites = (Array.isArray(citations) ? citations : []).map(normalizeCitation);
  const byIndex = {};
  cites.forEach((c) => { byIndex[c.index] = c; });
  const parts = String(text || "").split(/(\[\d+\])/g);

  return (
    <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-pre:my-2 prose-a:text-primary hover:prose-a:opacity-80">
      {parts.map((part, i) => {
        const m = part.match(/^\[(\d+)\]$/);
        if (m) {
          const idx = parseInt(m[1], 10);
          const cite = byIndex[idx];
          if (cite) return <InlineCitation key={i} cite={cite} onOpenCitation={onOpenCitation} />;
          return <span key={i}>{part}</span>;
        }
        if (!part) return null;
        return (
          <ReactMarkdown
            key={i}
            components={{ p: ({ children }) => <span>{children}</span> }}
          >
            {part}
          </ReactMarkdown>
        );
      })}
    </div>
  );
}

function MetadataAccordion({ citations, onOpenCitation }) {
  const [open, setOpen] = useState(false);
  const cites = (Array.isArray(citations) ? citations : []).map(normalizeCitation);
  if (cites.length === 0) return null;

  return (
    <div className="mt-2 overflow-hidden rounded-xl border border-border bg-surface-2 shadow-sm">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3.5 py-2.5 text-[12px] font-semibold text-foreground/80 transition-colors hover:bg-accent/60 hover:text-foreground"
      >
        <span className="flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5 text-primary" />
          {cites.length} source{cites.length > 1 ? "s" : ""}
        </span>
        <ChevronDown className={"h-4 w-4 transition-transform " + (open ? "rotate-180" : "")} />
      </button>
      {open && (
        <div className="space-y-2 border-t border-border px-3 py-2.5 animate-in fade-in duration-200">
          {cites.map((c, i) => {
            const openable = isOpenable(c);
            return (
              <div
                key={i}
                onClick={() => openable && onOpenCitation && onOpenCitation(c)}
                className={
                  "rounded-lg border border-border bg-surface-3 p-3 ring-1 ring-black/5 dark:ring-white/5 transition-colors " +
                  (openable ? "cursor-pointer hover:border-primary/40 hover:bg-accent/40" : "")
                }
                title={openable ? "Open source PDF" : undefined}
              >
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-accent text-[10px] text-primary ring-1 ring-primary/10">
                    {c.index}
                  </span>
                  <span className="truncate" title={c.source}>{humanizeFilename(c.source)}</span>
                  {c.page != null && <span className="shrink-0 text-muted-foreground">(Page {c.page})</span>}
                  {openable && (
                    <span className="ml-auto shrink-0 text-[10px] font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">Open \u2192</span>
                  )}
                </div>
                {c.snippet && (
                  <p className="text-[11px] leading-relaxed text-muted-foreground">{c.snippet}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MessageActions({ text, onRegenerate, onFeedback }) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFeedback = (type) => {
    setFeedback(type);
    if (onFeedback) onFeedback(type, text);
  };

  return (
    <div className="mt-2 flex items-center gap-1 text-muted-foreground opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
      <button
        onClick={handleCopy}
        className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-accent hover:text-foreground"
        title="Copy response"
      >
        {copied ? <Check className="h-4.5 w-4.5 text-emerald-500" /> : <Copy className="h-4.5 w-4.5" />}
      </button>

      <button
        onClick={() => onRegenerate && onRegenerate()}
        className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-accent hover:text-foreground"
        title="Regenerate response"
      >
        <RefreshCw className="h-4.5 w-4.5" />
      </button>

      <div className="mx-1 h-4 w-px bg-border" />

      <button
        onClick={() => handleFeedback("up")}
        className={
          "flex h-8 w-8 items-center justify-center rounded-md transition-colors " +
          (feedback === "up" ? "bg-emerald-500/10 text-emerald-600" : "hover:bg-accent hover:text-emerald-600")
        }
        title="Good response"
      >
        <ThumbsUp className="h-4.5 w-4.5" />
      </button>

      <button
        onClick={() => handleFeedback("down")}
        className={
          "flex h-8 w-8 items-center justify-center rounded-md transition-colors " +
          (feedback === "down" ? "bg-red-500/10 text-red-600" : "hover:bg-accent hover:text-red-600")
        }
        title="Bad response"
      >
        <ThumbsDown className="h-4.5 w-4.5" />
      </button>
    </div>
  );
}

function VersionSwitcher({ versions, current, onSelect }) {
  if (!Array.isArray(versions) || versions.length < 2) return null;
  const idx = current ?? versions.length - 1;

  return (
    <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] text-muted-foreground shadow-sm">
      <button
        onClick={() => onSelect(Math.max(0, idx - 1))}
        disabled={idx <= 0}
        className="rounded px-1.5 py-0.5 transition-colors hover:bg-accent disabled:opacity-40"
      >
        {"<"}
      </button>
      <span className="font-medium text-foreground">
        Version {idx + 1} / {versions.length}
      </span>
      <button
        onClick={() => onSelect(Math.min(versions.length - 1, idx + 1))}
        disabled={idx >= versions.length - 1}
        className="rounded px-1.5 py-0.5 transition-colors hover:bg-accent disabled:opacity-40"
      >
        {">"}
      </button>
    </div>
  );
}

function AiMessage({ text, citations, versions, currentVersion, onSelectVersion, onRegenerate, onFeedback, onOpenCitation, tourAnchors = false }) {
  return (
    <div className="flex items-start gap-3 group animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-1 ring-primary/10">
        <Bot className="h-4.5 w-4.5" />
      </div>
      <div className="max-w-[88%] space-y-2">
        {onSelectVersion && (
          <VersionSwitcher versions={versions} current={currentVersion} onSelect={onSelectVersion} />
        )}

        <div
          data-tour={tourAnchors ? "answer-citations" : undefined}
          className="rounded-2xl rounded-tl-sm border border-border bg-surface-2 px-5 py-4 text-[14.5px] text-card-foreground shadow-sm leading-7"
        >
          <AnswerWithCitations text={text && text.trim() ? text : " "} citations={citations} onOpenCitation={onOpenCitation} />
        </div>

        <div data-tour={tourAnchors ? "answer-sources" : undefined}>
          <MetadataAccordion citations={citations} onOpenCitation={onOpenCitation} />
        </div>

        <div data-tour={tourAnchors ? "answer-actions" : undefined}>
          <MessageActions text={text} onRegenerate={onRegenerate} onFeedback={onFeedback} />
        </div>
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-start gap-3 animate-in fade-in duration-300">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-1 ring-primary/10">
        <Bot className="h-4.5 w-4.5" />
      </div>
      <div className="rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3 shadow-md">
        <div className="flex gap-1">
          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" />
        </div>
      </div>
    </div>
  );
}

export default function ChatBox({ responses = [], isLoading = false, onRegenerate, onFeedback, onSelectVersion, onOpenCitation }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    });
    return () => cancelAnimationFrame(raf);
  }, [responses, isLoading]);

  if (responses.length === 0 && !isLoading) {
    return (
      <div className="flex-1 overflow-y-auto" data-tour="chat-viewport">
        <EmptyState />
      </div>
    );
  }

  const lastAiIndex = (() => {
    for (let i = responses.length - 1; i >= 0; i--) {
      const r = responses[i].role;
      if (r === "ai" || r === "assistant") return i;
    }
    return -1;
  })();

  return (
    <div className="flex-1 overflow-y-auto scroll-smooth" data-tour="chat-viewport">
      <div className="mx-auto max-w-4xl space-y-7 px-5 pb-8 pt-5">
        {responses.map((msg, i) => {
          const messageText = msg.text ?? msg.content ?? "";

          if (msg.role === "system") return <SystemMessage key={i} text={messageText} />;
          if (msg.role === "user") return <UserMessage key={i} text={messageText} />;
          if (msg.role === "ai" || msg.role === "assistant") {
            const isLast = i === lastAiIndex;
            return (
              <AiMessage
                key={i}
                text={messageText}
                citations={msg.citations}
                versions={msg.versions}
                currentVersion={msg.currentVersion}
                onSelectVersion={isLast && onSelectVersion ? (v) => onSelectVersion(i, v) : undefined}
                onRegenerate={isLast ? onRegenerate : undefined}
                onFeedback={onFeedback}
                onOpenCitation={onOpenCitation}
                tourAnchors={isLast}
              />
            );
          }
          return null;
        })}
        {isLoading && <TypingIndicator />}
        <div ref={bottomRef} className="h-4" />
      </div>
    </div>
  );
}
