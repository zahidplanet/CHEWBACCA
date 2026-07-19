"use client";

import { useEffect, useRef } from "react";
import { MessageCircle } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { ChatBubble } from "./ChatBubble";

export function ChatPanel({
  messages,
  dogName,
  onCorrect,
}: {
  messages: ChatMessage[];
  dogName: string;
  onCorrect: (messageId: string, corrected: string, note: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  return (
    <section className="glass-card flex min-h-0 flex-1 flex-col overflow-hidden">
      <header className="flex items-center justify-between border-b border-fx-line px-5 py-4">
        <div className="flex items-center gap-3">
          <MessageCircle className="h-4 w-4 text-fx-caesar" />
          <span className="fx-label !text-fx-ink">Live feed</span>
        </div>
        <span className="fx-num text-[10px] text-fx-muted">
          {messages.filter((m) => m.role === "dog").length} translations
        </span>
      </header>

      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5"
        data-testid="chat-feed"
      >
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm text-fx-slate">
              Waiting on {dogName}&apos;s first woo.
            </p>
            <p className="fx-label">translations appear here as she speaks</p>
          </div>
        ) : (
          messages.map((m) => (
            <ChatBubble key={m.id} message={m} onCorrect={onCorrect} />
          ))
        )}
      </div>
    </section>
  );
}
