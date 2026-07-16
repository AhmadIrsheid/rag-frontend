import { useState, useRef, useEffect, useCallback } from "react";
import { uploadDocument } from "@/services/ragService";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";

import Header from "./components/Header";
import ChatBox from "./components/ChatBox";
import UploadButton from "./components/UploadButton";
import Sidebar from "./components/Sidebar";
import FeedbackModal from "./components/FeedbackModal";
import DocsModal from "./components/DocsModal";
import PdfViewerModal from "./components/PdfViewerModal";
import GuidedTour from "./components/GuidedTour";

const TOUR_STEPS = [
  {
    selector: '[data-tour="new-chat"]',
    title: "Start a new conversation",
    body: "Click here anytime to open a fresh chat. Each conversation is saved automatically and appears in your history.",
    placement: "right",
  },
  {
    selector: '[data-tour="history"]',
    title: "Your conversation history",
    body: "All your chats live here, grouped by date. Hover any chat to rename or delete it \u2014 changes are saved instantly.",
    placement: "right",
  },
  {
    selector: '[data-tour="documents"]',
    title: "Shared knowledge base",
    body: "This shows how many documents are ingested. Open it to view any source PDF or remove documents you no longer need.",
    placement: "bottom",
  },
  {
    selector: '[data-tour="composer"]',
    title: "Ask anything",
    body: "Type your question here, or upload a PDF with the button on the left. Answers are grounded in your documents and include clickable citations.",
    placement: "top",
  },
  {
    selector: '[data-tour="chat-viewport"]',
    title: "Answers with sources",
    body: "Responses appear here. Click any citation number or source card to open the exact page of the source PDF. That's it \u2014 you're ready to go!",
    placement: "top",
  },
];

// Contextual tour: runs once, automatically, after the first real AI answer
// appears — because these elements only exist inside an answer bubble.
const ANSWER_TOUR_STEPS = [
  {
    selector: '[data-tour="answer-citations"]',
    title: "Grounded answers",
    body: "Every answer is built from your documents. The small numbers like [1] are citations \u2014 hover to preview, click to jump straight to that page in the source PDF.",
    placement: "top",
  },
  {
    selector: '[data-tour="answer-sources"]',
    title: "See the sources",
    body: "Expand this to review every source used \u2014 filename, page, and the exact snippet. Click any card to open the PDF.",
    placement: "top",
  },
  {
    selector: '[data-tour="answer-actions"]',
    title: "Rate & refine",
    body: "Copy the answer, regenerate a fresh one, or give \ud83d\udc4d / \ud83d\udc4e feedback \u2014 your rating helps improve future responses.",
    placement: "top",
  },
];

const API = "http://localhost:8000";

export default function App() {
  const [input, setInput] = useState("");
  const [responses, setResponses] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [chatThreads, setChatThreads] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);

  const [feedbackTarget, setFeedbackTarget] = useState(null);
  const [docsOpen, setDocsOpen] = useState(false);
  const [pdfTarget, setPdfTarget] = useState(null);
  const [tourRun, setTourRun] = useState(false);
  const [answerTourRun, setAnswerTourRun] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [docCount, setDocCount] = useState(0);

  const abortControllerRef = useRef(null);
  const currentChatIdRef = useRef(null);

  useEffect(() => {
    currentChatIdRef.current = currentChatId;
  }, [currentChatId]);

  const normalizeMessages = (messages = []) =>
    messages.map((m) => {
      const role = m.role === "assistant" ? "ai" : m.role;
      const text = m.text ?? m.content ?? "";
      const citations = m.citations || [];
      if (role === "ai") {
        return {
          role,
          text,
          citations,
          versions: [{ text, citations }],
          currentVersion: 0,
        };
      }
      return { role, text, citations };
    });

  const persistTitle = useCallback(async (chatId, title) => {
    try {
      await fetch(`${API}/api/history/chats/${chatId}/title`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
    } catch (error) {
      console.error("Failed to persist chat title", error);
    }
  }, []);

  // Rename a conversation manually (optimistic UI + persist to MongoDB).
  const handleRenameChat = useCallback(
    async (chatId, newTitle) => {
      const title = (newTitle || "").trim();
      if (!title) return;
      setChatThreads((prev) =>
        prev.map((t) => (t.id === chatId ? { ...t, title } : t))
      );
      await persistTitle(chatId, title);
    },
    [persistTitle]
  );

  // Delete a conversation (optimistic UI + backend DELETE).
  const handleDeleteChat = useCallback(
    async (chatId) => {
      const prevThreads = chatThreads;
      const remaining = prevThreads.filter((t) => t.id !== chatId);
      setChatThreads(remaining);

      // If we deleted the active chat, switch away from it.
      if (currentChatIdRef.current === chatId) {
        abortControllerRef.current?.abort();
        if (remaining.length > 0) {
          handleSelectChat(remaining[0].id);
        } else {
          setCurrentChatId(null);
          setResponses([]);
        }
      }

      try {
        const res = await fetch(`${API}/api/history/chats/${chatId}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error("Delete failed");
      } catch (error) {
        console.error("Failed to delete chat", error);
        // Rollback on failure.
        setChatThreads(prevThreads);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chatThreads]
  );

  const handleSelectChat = useCallback(async (chatId) => {
    abortControllerRef.current?.abort();
    setCurrentChatId(chatId);
    setIsLoading(true);
    try {
      const res = await fetch(`${API}/api/history/chats/${chatId}`);
      if (res.ok) {
        const data = await res.json();
        const msgs = normalizeMessages(data.messages);
        setResponses(msgs);
        // Retro-name legacy "New Conversation" threads from their first user message.
        const firstUser = msgs.find((m) => m.role === "user" && m.text && m.text.trim());
        if (firstUser) {
          const raw = firstUser.text.trim();
          const name = raw.length > 42 ? raw.slice(0, 42).trim() + "\u2026" : raw;
          setChatThreads((prev) => {
            const target = prev.find((t) => t.id === chatId);
            const isDefault = target && (!target.title || /^new conversation$/i.test((target.title || "").trim()));
            if (isDefault) persistTitle(chatId, name);
            return prev.map((t) => {
              if (t.id !== chatId) return t;
              const def = !t.title || /^new conversation$/i.test((t.title || "").trim());
              return def ? { ...t, title: name } : t;
            });
          });
        }
      }
    } catch (error) {
      console.error("Failed to fetch chat messages", error);
    } finally {
      setIsLoading(false);
    }
  }, [persistTitle]);

  useEffect(() => {
    const fetchChats = async () => {
      try {
        const res = await fetch(`${API}/api/history/chats`);
        if (res.ok) {
          const data = await res.json();
          setChatThreads(data.chats);
          if (data.chats.length > 0) {
            handleSelectChat(data.chats[0].id);
          }
        }
      } catch (error) {
        console.error("Failed to load chat history", error);
      }
    };
    fetchChats();
  }, [handleSelectChat]);

  // Auto-launch the tour once, on the very first visit.
  useEffect(() => {
    try {
      if (!localStorage.getItem("aida_tour_done")) {
        const t = setTimeout(() => setTourRun(true), 700);
        return () => clearTimeout(t);
      }
    } catch (e) { /* ignore */ }
  }, []);

  const finishTour = useCallback(() => {
    setTourRun(false);
    try { localStorage.setItem("aida_tour_done", "1"); } catch (e) { /* ignore */ }
  }, []);

  // Contextual answer tour: fires once, after the first real answer renders.
  useEffect(() => {
    if (isLoading) return;                                       // wait for streaming to finish
    if (tourRun) return;                                         // don't overlap the main tour
    try {
      if (localStorage.getItem("aida_answer_tour_done")) return; // already shown
      if (!localStorage.getItem("aida_tour_done")) return;       // main tour must run first
    } catch (e) { return; }

    const hasAnswer = responses.some((r) => r.role === "ai" || r.role === "assistant");
    if (!hasAnswer) return;

    const t = setTimeout(() => {
      // Only launch if the anchor is actually in the DOM.
      if (typeof document !== "undefined" && document.querySelector('[data-tour="answer-citations"]')) {
        setAnswerTourRun(true);
      }
    }, 900); // let layout + citations settle
    return () => clearTimeout(t);
  }, [responses, isLoading, tourRun]);

  const finishAnswerTour = useCallback(() => {
    setAnswerTourRun(false);
    try { localStorage.setItem("aida_answer_tour_done", "1"); } catch (e) { /* ignore */ }
  }, []);

  useEffect(() => {
    const fetchDocCount = async () => {
      try {
        const res = await fetch(`${API}/api/rag/documents`);
        if (res.ok) {
          const data = await res.json();
          setDocCount(typeof data.count === "number" ? data.count : (data.documents?.length || 0));
        }
      } catch (error) {
        console.error("Failed to load document count", error);
      }
    };
    fetchDocCount();
  }, []);

  const createChat = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/history/chats`, { method: "POST" });
      if (res.ok) {
        const newChat = await res.json();
        setChatThreads((prev) => [newChat, ...prev]);
        setCurrentChatId(newChat.id);
        setResponses([]);
        return newChat.id;
      }
    } catch (error) {
      console.error("Failed to create new chat", error);
    }
    return null;
  }, []);

  const handleNewChat = useCallback(async () => {
    abortControllerRef.current?.abort();
    await createChat();
  }, [createChat]);

  const streamAnswer = useCallback(async (userMsg, chatId, isRegenerate = false) => {
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let aiStreamedText = "";
    let aiCitations = [];

    try {
      const res = await fetch(`${API}/api/rag/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg, chat_id: chatId }),
        signal: controller.signal,
      });

      if (!res.ok) throw new Error("Failed to connect to AI engine");

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");

      setIsLoading(false);

      setResponses((prev) => {
        const next = [...prev];
        if (isRegenerate) {
          const last = next.length - 1;
          if (last >= 0 && next[last].role === "ai") {
            const existingVersions = Array.isArray(next[last].versions)
              ? next[last].versions
              : [{ text: next[last].text, citations: next[last].citations || [] }];
            const versions = [...existingVersions, { text: " ", citations: [] }];
            next[last] = {
              ...next[last],
              text: " ",
              citations: [],
              versions,
              currentVersion: versions.length - 1,
            };
            return next;
          }
        }
        next.push({
          role: "ai",
          text: " ",
          citations: [],
          versions: [{ text: " ", citations: [] }],
          currentVersion: 0,
        });
        return next;
      });

      const applyChunk = () => {
        setResponses((prev) => {
          const next = [...prev];
          const last = next.length - 1;
          if (last < 0 || next[last].role !== "ai") return next;
          const versions = Array.isArray(next[last].versions)
            ? [...next[last].versions]
            : [{ text: aiStreamedText, citations: aiCitations }];
          const vIdx = next[last].currentVersion ?? versions.length - 1;
          versions[vIdx] = { text: aiStreamedText, citations: aiCitations };
          next[last] = {
            ...next[last],
            text: aiStreamedText,
            citations: aiCitations,
            versions,
            currentVersion: vIdx,
          };
          return next;
        });
      };

      let streamDone = false;
      while (!streamDone) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split(String.fromCharCode(10));

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.replace("data: ", "");

          if (payload === "[DONE]") {
            streamDone = true;
            break;
          }
          if (payload.startsWith("CITATIONS|||")) {
            try {
              aiCitations = JSON.parse(payload.replace("CITATIONS|||", ""));
            } catch (e) {
              console.error("Failed to parse citations", e);
            }
          } else if (!payload.startsWith("ERROR|||")) {
            aiStreamedText += payload;
          }
        }

        applyChunk();
      }
    } catch (error) {
      if (error.name === "AbortError") {
        console.info("Stream aborted.");
        return;
      }
      console.error("Chat Error:", error);
      setIsLoading(false);
      setResponses((prev) => {
        const next = [...prev];
        const last = next.length - 1;
        if (last >= 0 && next[last].role === "ai") {
          next[last] = { ...next[last], text: "Error connecting to backend services." };
        }
        return next;
      });
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput("");

    let chatId = currentChatIdRef.current;
    if (!chatId) {
      chatId = await createChat();
    }

    // Auto-name the conversation from the first user message (and persist it).
    {
      const autoName = userMsg.length > 42 ? userMsg.slice(0, 42).trim() + "\u2026" : userMsg;
      setChatThreads((prev) => {
        const target = prev.find((t) => t.id === chatId);
        const isDefault = target && (!target.title || /^new conversation$/i.test((target.title || "").trim()));
        if (isDefault) persistTitle(chatId, autoName);
        return prev.map((t) => {
          if (t.id !== chatId) return t;
          const def = !t.title || /^new conversation$/i.test((t.title || "").trim());
          return def ? { ...t, title: autoName } : t;
        });
      });
    }

    setResponses((prev) => [...prev, { role: "user", text: userMsg }]);
    await streamAnswer(userMsg, chatId, false);
  };

  const handleRegenerate = async () => {
    if (isLoading) return;

    let lastUser = null;
    for (let i = responses.length - 1; i >= 0; i--) {
      if (responses[i].role === "user") {
        lastUser = responses[i].text;
        break;
      }
    }
    if (!lastUser) return;

    await streamAnswer(lastUser, currentChatIdRef.current, true);
  };

  const handleSelectVersion = (msgIndex, versionIndex) => {
    setResponses((prev) => {
      const next = [...prev];
      const msg = next[msgIndex];
      if (!msg || msg.role !== "ai" || !Array.isArray(msg.versions)) return prev;
      const v = msg.versions[versionIndex];
      if (!v) return prev;
      next[msgIndex] = {
        ...msg,
        currentVersion: versionIndex,
        text: v.text,
        citations: v.citations || [],
      };
      return next;
    });
  };

  const handleFeedback = async (rating, messageText) => {
    if (rating === "down") {
      setFeedbackTarget(messageText);
      return;
    }
    try {
      await fetch(`${API}/api/feedback/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: currentChatIdRef.current,
          message_text: messageText,
          rating: "up",
          reasons: [],
          comment: null,
        }),
      });
    } catch (e) {
      console.error("Failed to submit feedback", e);
    }
  };

  const submitDetailedFeedback = async ({ reasons, comment }) => {
    await fetch(`${API}/api/feedback/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: currentChatIdRef.current,
        message_text: feedbackTarget,
        rating: "down",
        reasons,
        comment: comment || null,
      }),
    });
  };

  // Open the source PDF for a citation, jumping to its page.
  const handleOpenCitation = useCallback((cite) => {
    if (!cite || !cite.source) return;
    const page = Number(cite.page);
    setPdfTarget({
      filename: cite.source,
      page: Number.isFinite(page) && page > 0 ? page : null,
    });
  }, []);

  const handleFileUpload = async (file) => {
    setIsUploading(true);
    setResponses((prev) => [...prev, { role: "system", text: `Uploading ${file.name}...` }]);
    try {
      const data = await uploadDocument(file);
      setResponses((prev) => [...prev, { role: "system", text: `${data.message}` }]);
      try {
        const dres = await fetch(`${API}/api/rag/documents`);
        if (dres.ok) {
          const dd = await dres.json();
          setDocCount(typeof dd.count === "number" ? dd.count : (dd.documents?.length || 0));
        }
      } catch (e) { /* ignore */ }
    } catch (error) {
      console.error("Upload Error:", error);
      setResponses((prev) => [...prev, { role: "system", text: `Failed to process ${file.name}.` }]);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-background text-foreground font-sans overflow-hidden">
      <Sidebar
        chatThreads={chatThreads}
        currentChatId={currentChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
      />

      <main className="flex-1 flex flex-col h-full bg-surface-1 relative">
        <Header
          connected={true}
          docCount={docCount}
          onOpenDocs={() => setDocsOpen(true)}
          onStartTour={() => setTourRun(true)}
        />

        <ChatBox
          responses={responses}
          isLoading={isLoading}
          onRegenerate={handleRegenerate}
          onFeedback={handleFeedback}
          onSelectVersion={handleSelectVersion}
          onOpenCitation={handleOpenCitation}
        />

        <div className="border-t border-border/80 bg-background/95 px-4 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/80" data-tour="composer">
          <div className="mx-auto flex max-w-3xl items-end gap-2.5">
            <UploadButton onUpload={handleFileUpload} isUploading={isUploading} />

            <div className="flex flex-1 items-center rounded-2xl border border-input bg-surface-2 px-3.5 shadow-sm transition-all focus-within:border-primary/70 focus-within:ring-4 focus-within:ring-primary/10">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 bg-transparent py-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                placeholder="Query the document database..."
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
              />
            </div>

            <Button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="h-11 gap-2 rounded-2xl bg-primary px-5 text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-95 hover:shadow-md"
            >
              <Send className="h-4 w-4" />
              Send
            </Button>
          </div>
          <div className="mx-auto mt-2 flex max-w-4xl items-center justify-center gap-2 text-center text-xs text-muted-foreground/90">
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              Shared knowledge base
            </span>
            <span>Responses draw on all ingested documents and may include citations.</span>
          </div>
        </div>
      </main>

      <FeedbackModal
        open={feedbackTarget !== null}
        onClose={() => setFeedbackTarget(null)}
        onSubmit={submitDetailedFeedback}
      />

      <DocsModal
        open={docsOpen}
        onClose={() => setDocsOpen(false)}
        onOpenPdf={(filename) => setPdfTarget({ filename, page: null })}
        onDocsChanged={async () => {
          try {
            const res = await fetch(`${API}/api/rag/documents`);
            if (res.ok) {
              const data = await res.json();
              setDocCount(typeof data.count === "number" ? data.count : (data.documents?.length || 0));
            }
          } catch (e) { /* ignore */ }
        }}
      />

      <PdfViewerModal
        open={pdfTarget !== null}
        filename={pdfTarget?.filename}
        page={pdfTarget?.page}
        onClose={() => setPdfTarget(null)}
      />

      <GuidedTour run={tourRun} steps={TOUR_STEPS} onClose={finishTour} />
      <GuidedTour run={answerTourRun} steps={ANSWER_TOUR_STEPS} onClose={finishAnswerTour} />
    </div>
  );
}
