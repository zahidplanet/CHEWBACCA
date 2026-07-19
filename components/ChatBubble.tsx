"use client";

import { useState } from "react";
import { GraduationCap, PencilLine } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { CorrectionSheet } from "./CorrectionSheet";

const SOUND_LABEL: Record<string, string> = {
  howl: "HOWL",
  bark: "BARK",
  whine: "WHINE",
  growl: "GROWL",
  other: "WOO",
};

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChatBubble({
  message,
  onCorrect,
}: {
  message: ChatMessage;
  onCorrect: (messageId: string, corrected: string, note: string) => void;
}) {
  const [editing, setEditing] = useState(false);

  if (message.role === "system") {
    return (
      <div className="animate-fade-in self-center py-1">
        <span className="fx-label">{message.text}</span>
      </div>
    );
  }

  if (message.role === "user") {
    return (
      <div className="animate-fade-in-up flex max-w-[85%] flex-col items-end gap-1 self-end">
        <div className="chat-bubble-user px-4 py-3 text-sm text-fx-slate">
          {message.text}
        </div>
        <span className="fx-num text-[10px] text-fx-muted">
          {formatTime(message.createdAt)}
        </span>
      </div>
    );
  }

  const taught = Boolean(message.correctedByEntryId);

  return (
    <div
      className="animate-fade-in-up flex max-w-[85%] flex-col gap-1 self-start"
      data-testid="chat-bubble"
    >
      <div className="flex items-center gap-3 pl-1">
        <span className="fx-label text-fx-caesar">
          {SOUND_LABEL[message.soundType ?? "other"]}
        </span>
        {typeof message.durationMs === "number" && (
          <span className="fx-num text-[10px] text-fx-muted">
            {(message.durationMs / 1000).toFixed(1)}s
          </span>
        )}
        {typeof message.confidence === "number" && (
          <span className="fx-num text-[10px] text-fx-muted">
            {(message.confidence * 100).toFixed(0)}%
          </span>
        )}
      </div>

      <div className="chat-bubble-dog px-4 py-3">
        {message.streaming && message.text === "" ? (
          <span className="flex items-center gap-1 py-1" aria-label="translating">
            <span className="chat-typing-dot" />
            <span className="chat-typing-dot" />
            <span className="chat-typing-dot" />
          </span>
        ) : (
          <p className="text-[15px] leading-relaxed text-fx-ink">
            {message.text}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3 pl-1">
        <span className="fx-num text-[10px] text-fx-muted">
          {formatTime(message.createdAt)}
        </span>
        {taught ? (
          <span
            className="flex items-center gap-1 text-[10px] text-fx-success"
            data-testid="taught-badge"
          >
            <GraduationCap className="h-3 w-3" />
            <span className="fx-label !text-fx-success">taught</span>
          </span>
        ) : (
          !message.streaming && (
            <button
              onClick={() => setEditing(true)}
              className="flex min-h-0 items-center gap-1 text-fx-muted transition-colors duration-micro hover:text-fx-caesar"
              data-testid="correct-button"
            >
              <PencilLine className="h-3 w-3" />
              <span className="fx-label">not quite?</span>
            </button>
          )
        )}
      </div>

      {editing && (
        <CorrectionSheet
          originalText={message.text}
          onSave={(corrected, note) => {
            onCorrect(message.id, corrected, note);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      )}
    </div>
  );
}
