# AIDA-RAG Frontend

React + Vite frontend for the **AIDA-RAG Enterprise Document Assistant**.

This app provides the chat interface, streamed answers, clickable page-level citations, an in-app PDF viewer, conversation management, feedback UI, and a zero-dependency guided tour.

---

## Related Repository

Backend repository: `<PASTE_BACKEND_REPO_URL_HERE>`

The backend must be running for the app to work. Default backend URL: `http://localhost:8000`.

---

## Features

- Token-by-token streamed answers (SSE)
- Inline citation markers and a sources accordion
- Click a citation to open the exact page of the source PDF
- In-app PDF viewer (zero external PDF dependencies)
- Persistent conversations: resume, rename, delete, auto-title
- Feedback loop: thumbs up/down with a detailed reasons modal
- Regenerate answer and switch between answer versions
- Collapsible sidebar
- Document manager (upload, list, delete)
- Guided tour: a 5-step onboarding tour plus a contextual 3-step tour that appears on the first real answer

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React + Vite (JavaScript) |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Components | shadcn/ui (Nova style, Slate) |
| Icons | lucide-react |
| Markdown | react-markdown |

Import alias: `@/` maps to `src/`.

---

## Quick Start

### 1. Clone

```bash
git clone <FRONTEND_REPO_URL> aida-rag-frontend
cd aida-rag-frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Run the dev server

```bash
npm run dev
```

App runs on:

```text
http://localhost:5173
```

The guided tour starts automatically on the first visit.

> Behind a corporate proxy that blocks npm, you can run Vite directly:
> ```bash
> node node_modules/vite/bin/vite.js
> ```

---

## Backend Connection

The API base URL is configured in the app as:

```text
http://localhost:8000
```

Endpoints used:

- `/api/rag/*` — chat streaming, documents, PDF
- `/api/history/*` — conversations
- `/api/feedback/*` — feedback

Make sure the backend is running before sending messages.

---

## Project Structure

```text
src/
  App.jsx                 state, streaming, tours
  components/
    ChatBox.jsx           messages, citations, actions
    Sidebar.jsx           conversations (rename/delete/collapse)
    Header.jsx            doc count, tour trigger
    DocsModal.jsx         document manager
    PdfViewerModal.jsx    in-app PDF viewer (page jump)
    FeedbackModal.jsx     detailed feedback
    GuidedTour.jsx        zero-dependency guided tour
  services/
    ragService.js         API helpers
```

---

## Guided Tour

- Main tour: 5 steps, auto-starts on first visit, restartable via the header help button.
- Answer tour: 3 contextual steps (citations, sources, feedback) that auto-start once, after the first real answer renders.

To replay both tours, run in the browser console:

```javascript
localStorage.removeItem("aida_tour_done");
localStorage.removeItem("aida_answer_tour_done");
location.reload();
```
