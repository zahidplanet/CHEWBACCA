"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";

/** Inline editor under a dog bubble: teach the app what she actually meant. */
export function CorrectionSheet({
  originalText,
  onSave,
  onCancel,
}: {
  originalText: string;
  onSave: (corrected: string, note: string) => void;
  onCancel: () => void;
}) {
  const [corrected, setCorrected] = useState(originalText);
  const [note, setNote] = useState("");

  return (
    <div
      className="glass-card mt-1 flex flex-col gap-3 p-4"
      data-testid="correction-sheet"
    >
      <span className="fx-label text-fx-caesar">What she actually meant</span>
      <textarea
        value={corrected}
        onChange={(e) => setCorrected(e.target.value)}
        rows={2}
        className="glass-input resize-none"
        data-testid="correction-text"
      />
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Context (optional) — e.g. she does this when the mail truck comes"
        className="glass-input"
        data-testid="correction-note"
      />
      <div className="flex gap-2">
        <button
          onClick={() => corrected.trim() && onSave(corrected.trim(), note.trim())}
          className="btn-secondary flex-1 !px-4"
          data-testid="correction-save"
        >
          <Check className="h-3.5 w-3.5" />
          Teach her
        </button>
        <button onClick={onCancel} className="btn-ghost !px-4" aria-label="Cancel">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
