# CLAUDE.md — Frontend AI Tooling Guide & Conventions

AI-customization artifact for the **AIDA-RAG Frontend**. Documents how AI tooling was used and the conventions any AI assistant must follow when contributing to this app.

---

## 1. AI Tooling Used

| Tool | Role |
|---|---|
| **AIDA (AI Dar Assistant)** | Pair-programming "Tech Lead": generated React components (`GuidedTour.jsx`, `PdfViewerModal.jsx`, `DocsModal.jsx`), the streaming logic in `App.jsx`, and documentation. |
| **AI-assisted debugging** | `EBUSY` file locks, a broken portable Node/npm toolchain, citation rendering, and tour popover overflow. |

**Impact & constraint handling:** The corporate proxy blocked npm/npx, so AI drove a **zero-dependency strategy** — the guided tour (box-shadow spotlight) and PDF viewer (`<iframe … #page=N>`) were built with **no new packages**. Features like document delete with optimistic-UI rollback shipped in single sessions.

---

## 2. Conventions (rules for any AI contributor)

### Stack (do not change without discussion)
- Vite + React in **JavaScript (NOT TypeScript)**. Tailwind CSS **v4** via `@tailwindcss/vite`. shadcn/ui (Nova, Slate). Import alias `@/` → `src/`.

### Rules
- **Prefer zero new dependencies** — the build environment sits behind a proxy that blocks npm.
- Use design tokens (`bg-surface-2`, `text-muted-foreground`, `border-border`), never hard-coded hex.
- Streaming lives in `App.jsx` (`streamAnswer`); parse `data: <token>`, `data: CITATIONS|||<json>`, `data: [DONE]`. Preserve this contract.
- Citations are `{ index, source, page, snippet }`; only `.pdf` sources are openable.
- Keep optimistic UI + rollback for any mutation (rename, delete).
- `data-tour="..."` attributes are tour anchors — don't remove them.
- Frontend-only changes hot-reload; no server restart needed.

---

## 3. Prompting Patterns That Worked

- Paste the current file before requesting an edit so the AI merges precisely.
- State constraints explicitly ("no new npm packages", "JS not TS", "corporate proxy").
- Ask for copy-paste-ready PowerShell commands.
- Verify every AI change in the running app before committing.

---

## Related
- Backend repository: `<PASTE_BACKEND_REPO_URL_HERE>`
