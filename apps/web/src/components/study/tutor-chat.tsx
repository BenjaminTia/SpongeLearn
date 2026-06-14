"use client";

import { useState, useRef, useEffect } from "react";
import {
  MessageCircle, Send, Loader2, Bot, User, BookmarkPlus,
  ChevronDown, ChevronUp, CheckCircle2, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "tutor";
  content: string;
  sourceRefs?: Array<{ chapter?: string; section?: string; pageOrSlide?: string }>;
  saved?: boolean;
}

interface TutorChatProps {
  documentId: string;
  notePageId: string;
  noteTitle: string;
  documentContent: string;
  onSaveToNotes?: (question: string, answer: string) => void;
  className?: string;
}

export function TutorChat({
  documentId,
  notePageId,
  noteTitle,
  documentContent,
  onSaveToNotes,
  className,
}: TutorChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "tutor",
      content: `Hi! I'm your AI tutor for "${noteTitle}". Ask me anything about this concept — I'll explain it using the source material. I can break things down simply, go deeper, give examples, or clarify confusing points.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  async function handleSend() {
    const q = input.trim();
    if (!q || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: q }]);
    setLoading(true);

    try {
      const res = await fetch("/api/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId,
          notePageId,
          question: q,
          context: documentContent.slice(0, 12000),
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok) {
        throw new Error("Tutor API error");
      }

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "tutor",
          content: data.answer,
          sourceRefs: data.sourceRefs,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: "tutor",
          content: "Sorry, I had trouble answering that. Please check your API key in Settings and try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSaveToNotes(index: number) {
    const msg = messages[index];
    if (!msg || msg.role !== "tutor" || msg.saved) return;

    // Find the user question before this answer
    const userMsg = messages[index - 1];
    const question = userMsg?.role === "user" ? userMsg.content : "Follow-up question";

    onSaveToNotes?.(question, msg.content);

    setMessages((prev) =>
      prev.map((m, i) => (i === index ? { ...m, saved: true } : m))
    );
  }

  return (
    <div className={cn("flex flex-col border-l bg-card", className)}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-primary" />
          <span className="font-semibold text-sm">AI Tutor</span>
          <Sparkles className="h-3 w-3 text-primary/50" />
        </div>
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-muted-foreground hover:text-foreground"
        >
          {isCollapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {!isCollapsed && (
        <>
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-4 min-h-0">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={cn(
                  "flex gap-2",
                  msg.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                {msg.role === "tutor" && (
                  <Bot className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                )}
                <div
                  className={cn(
                    "rounded-lg px-3 py-2 text-sm max-w-[85%]",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  )}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>

                  {/* Source refs */}
                  {msg.sourceRefs && msg.sourceRefs.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-border/50">
                      <p className="text-xs opacity-70">Sources:</p>
                      {msg.sourceRefs.map((ref, j) => (
                        <p key={j} className="text-xs opacity-60">
                          {ref.chapter && `Ch. ${ref.chapter}`}
                          {ref.section && `, ${ref.section}`}
                          {ref.pageOrSlide && `, p. ${ref.pageOrSlide}`}
                        </p>
                      ))}
                    </div>
                  )}

                  {/* Save button for tutor messages */}
                  {msg.role === "tutor" && i > 0 && (
                    <button
                      onClick={() => handleSaveToNotes(i)}
                      disabled={msg.saved}
                      className={cn(
                        "mt-2 flex items-center gap-1 text-xs transition-colors",
                        msg.saved
                          ? "text-green-600 cursor-default"
                          : "text-muted-foreground hover:text-primary"
                      )}
                    >
                      {msg.saved ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Saved to notes
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-3 w-3" /> Save to notes
                        </>
                      )}
                    </button>
                  )}
                </div>
                {msg.role === "user" && (
                  <User className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-2">
                <Bot className="h-5 w-5 text-primary mt-0.5" />
                <div className="rounded-lg px-3 py-2 bg-muted">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question about this concept..."
                className="flex-1 text-sm"
                disabled={loading}
              />
              <Button type="submit" size="icon" disabled={loading || !input.trim()}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
