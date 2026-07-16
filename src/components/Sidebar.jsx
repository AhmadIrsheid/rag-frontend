import { useMemo, useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Plus,
  MessageSquare,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  MoreHorizontal,
  Pencil,
  Trash2,
  Check,
  X,
} from "lucide-react";

function groupThreads(threads) {
  const now = Date.now();
  const day = 86400000;
  const groups = { Today: [], Yesterday: [], "Previous 7 days": [], Earlier: [] };
  const noDate = [];
  threads.forEach((t) => {
    const raw = t.updated_at || t.created_at || t.timestamp;
    const ts = raw ? new Date(raw).getTime() : NaN;
    if (isNaN(ts)) { noDate.push(t); return; }
    const diff = now - ts;
    if (diff < day) groups["Today"].push(t);
    else if (diff < 2 * day) groups["Yesterday"].push(t);
    else if (diff < 7 * day) groups["Previous 7 days"].push(t);
    else groups["Earlier"].push(t);
  });
  const ordered = Object.entries(groups).filter(([, arr]) => arr.length > 0);
  if (noDate.length) ordered.push(["Recent", noDate]);
  return ordered;
}

function ThreadRow({ thread, active, collapsed, onSelectChat, onRenameChat, onDeleteChat }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(thread.title);
  const menuRef = useRef(null);
  const toggleRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e) => {
      if (toggleRef.current && toggleRef.current.contains(e.target)) return;
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      setMenuOpen(false);
    };
    const id = setTimeout(() => document.addEventListener("mousedown", onDown), 0);
    return () => {
      clearTimeout(id);
      document.removeEventListener("mousedown", onDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (editing) {
      setDraft(thread.title);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [editing, thread.title]);

  const commitRename = () => {
    const name = draft.trim();
    if (name && name !== thread.title) onRenameChat(thread.id, name);
    setEditing(false);
  };

  const cancelRename = () => {
    setDraft(thread.title);
    setEditing(false);
  };

  // Collapsed: icon-only row, centered, no menu (menu lives in expanded mode).
  if (collapsed) {
    return (
      <button
        onClick={() => onSelectChat(thread.id)}
        title={thread.title}
        className={
          "flex h-10 w-10 items-center justify-center rounded-xl transition-colors " +
          (active ? "bg-sidebar-accent text-primary" : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground")
        }
      >
        <MessageSquare className="h-[18px] w-[18px]" />
      </button>
    );
  }

  if (editing) {
    return (
      <div className="flex items-center gap-1.5 rounded-xl bg-sidebar-accent px-2.5 py-2 ring-1 ring-primary/25">
        <MessageSquare className="h-4 w-4 shrink-0 text-primary" />
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename();
            if (e.key === "Escape") cancelRename();
          }}
          className="min-w-0 flex-1 bg-transparent text-sm text-sidebar-foreground focus:outline-none"
          maxLength={80}
        />
        <button
          onClick={commitRename}
          title="Save"
          className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-3 hover:text-primary"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={cancelRename}
          title="Cancel"
          className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-3 hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      className={
        "group relative w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition-all cursor-pointer " +
        (active
          ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm ring-1 ring-primary/15"
          : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground")
      }
      onClick={() => onSelectChat(thread.id)}
    >
      {active && <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-primary" />}
      <MessageSquare
        className={
          "h-4 w-4 shrink-0 transition-colors " +
          (active ? "text-primary" : "text-muted-foreground group-hover:text-sidebar-foreground")
        }
      />
      <span className="min-w-0 flex-1 truncate">{thread.title}</span>

      <button
        ref={toggleRef}
        onClick={(e) => {
          e.stopPropagation();
          if (!menuOpen && toggleRef.current) {
            const r = toggleRef.current.getBoundingClientRect();
            setMenuPos({ top: r.bottom + 4, left: Math.max(8, r.right - 144) });
          }
          setMenuOpen((v) => !v);
        }}
        title="Options"
        className={
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-all hover:bg-surface-3 hover:text-foreground " +
          (menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100")
        }
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {menuOpen && (
        <div
          ref={menuRef}
          style={{ top: menuPos.top, left: menuPos.left }}
          className="fixed z-50 w-36 overflow-hidden rounded-lg border border-sidebar-border bg-surface-2 py-1 shadow-lg"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              setMenuOpen(false);
              setEditing(true);
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <Pencil className="h-3.5 w-3.5" />
            Rename
          </button>
          <button
            onClick={() => {
              setMenuOpen(false);
              if (window.confirm(`Delete "${thread.title}"? This cannot be undone.`)) {
                onDeleteChat(thread.id);
              }
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-red-500 hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

export default function Sidebar({
  chatThreads = [],
  currentChatId,
  onSelectChat,
  onNewChat,
  onRenameChat,
  onDeleteChat,
  collapsed = false,
  onToggleCollapse,
}) {
  const grouped = useMemo(() => groupThreads(chatThreads), [chatThreads]);

  return (
    <aside
      className={
        "shrink-0 h-full flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border " +
        "transition-[width] duration-300 ease-in-out overflow-hidden " +
        (collapsed ? "w-20" : "w-72")
      }
    >
      {/* Header: brand + collapse toggle. Same horizontal padding in both states. */}
      <div
        className={
          "flex h-16 items-center border-b border-sidebar-border " +
          (collapsed ? "flex-col justify-center gap-2 px-2" : "justify-between px-5")
        }
      >
        <div className="flex flex-col leading-none">
          <span
            className={
              "font-bold lowercase tracking-tight text-primary transition-all duration-300 " +
              (collapsed ? "text-xl" : "text-2xl")
            }
          >
            dar
          </span>
          {!collapsed && (
            <span className="mt-1 whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
              making progress together
            </span>
          )}
        </div>
        <button
          onClick={onToggleCollapse}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
        >
          {collapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
        </button>
      </div>

      {/* New Chat */}
      <div className={"pt-3 " + (collapsed ? "px-3" : "px-3")} data-tour="new-chat">
        {collapsed ? (
          <button
            onClick={onNewChat}
            title="New chat"
            className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-95 hover:shadow-md"
          >
            <Plus className="h-5 w-5" />
          </button>
        ) : (
          <Button
            onClick={onNewChat}
            className="w-full gap-2 rounded-xl bg-primary text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-95 hover:shadow-md"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </Button>
        )}
      </div>

      {/* Search (expanded only) */}
      {!collapsed && (
        <div className="px-3 pt-3">
          <div className="flex items-center gap-2 rounded-lg border border-sidebar-border bg-surface-1/60 px-2.5 py-2 text-muted-foreground">
            <Search className="h-3.5 w-3.5" />
            <input
              placeholder="Search conversations"
              className="w-full bg-transparent text-[12px] placeholder:text-muted-foreground/70 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Thread list */}
      <div
        className={"flex-1 overflow-y-auto overflow-x-hidden pb-3 pt-3 " + (collapsed ? "px-3" : "px-2")}
        data-tour="history"
      >
        {collapsed ? (
          <div className="flex flex-col items-center gap-1">
            {chatThreads.map((thread) => (
              <ThreadRow
                key={thread.id}
                thread={thread}
                active={thread.id === currentChatId}
                collapsed
                onSelectChat={onSelectChat}
                onRenameChat={onRenameChat}
                onDeleteChat={onDeleteChat}
              />
            ))}
          </div>
        ) : (
          <>
            {grouped.length === 0 && (
              <p className="px-3 py-6 text-center text-[12px] text-muted-foreground">No conversations yet.</p>
            )}
            {grouped.map(([label, items]) => (
              <div key={label} className="mb-3">
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">{label}</p>
                <div className="space-y-1">
                  {items.map((thread) => (
                    <ThreadRow
                      key={thread.id}
                      thread={thread}
                      active={thread.id === currentChatId}
                      collapsed={false}
                      onSelectChat={onSelectChat}
                      onRenameChat={onRenameChat}
                      onDeleteChat={onDeleteChat}
                    />
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Footer */}
      <div className={"border-t border-sidebar-border py-3 " + (collapsed ? "px-2" : "px-4")}>
        {collapsed ? (
          <div className="flex justify-center">
            <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">v2.0</span>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-muted-foreground">Enterprise RAG</p>
            <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">v2.0</span>
          </div>
        )}
      </div>
    </aside>
  );
}
