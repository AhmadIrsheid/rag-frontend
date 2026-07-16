import { Settings, Database, HelpCircle } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

export default function Header({ connected = true, docCount, onOpenDocs, onStartTour }) {
  return (
    <header className="flex items-center justify-between h-16 px-6 border-b border-border bg-surface-1/70 backdrop-blur-md">
      <div>
        <h1 className="text-[15px] font-semibold text-foreground tracking-tight leading-tight">
          Enterprise RAG Assistant
        </h1>
        <p className="text-xs text-muted-foreground leading-tight">Ask questions across your ingested documents</p>
      </div>

      <div className="flex items-center gap-2.5">
        {typeof docCount === "number" && (
          <button
            onClick={onOpenDocs}
            title="View ingested documents"
            data-tour="documents"
            className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:inline-flex"
          >
            <Database className="h-3.5 w-3.5 text-primary" />
            {docCount} doc{docCount === 1 ? "" : "s"}
          </button>
        )}

        <span
          className={
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 " +
            (connected
              ? "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400"
              : "bg-red-500/10 text-red-600 ring-red-500/20 dark:text-red-400")
          }
        >
          <span className="relative flex h-1.5 w-1.5">
            {connected && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            )}
            <span className={"relative inline-flex h-1.5 w-1.5 rounded-full " + (connected ? "bg-emerald-500" : "bg-red-500")} />
          </span>
          {connected ? "Connected" : "Disconnected"}
        </span>

        <button
          onClick={onStartTour}
          title="Take a quick tour"
          data-tour="tour-button"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-primary"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <ThemeToggle />

        <button
          title="Settings"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
