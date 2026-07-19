"use client";

import { useState } from "react";
import { Dog, Plus } from "lucide-react";
import type { DogProfile, VocabularyEntry } from "@/lib/types";

/** Her profile: what the vision call learned + what her human has taught. */
export function ProfileCard({
  profile,
  vocabulary,
  onAddNote,
}: {
  profile: DogProfile;
  vocabulary: VocabularyEntry[];
  onAddNote: (note: string) => void;
}) {
  const [note, setNote] = useState("");

  function submit() {
    const trimmed = note.trim();
    if (!trimmed) return;
    onAddNote(trimmed);
    setNote("");
  }

  return (
    <div className="glass-card flex flex-col gap-4 p-5">
      <div className="flex items-center gap-3">
        {profile.photoDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.photoDataUrl}
            alt={profile.name}
            className="h-12 w-12 rounded-control object-cover shadow-clay-sm"
          />
        ) : (
          <span className="fx-clay flex h-12 w-12 items-center justify-center">
            <Dog className="h-5 w-5 text-fx-caesar" />
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-medium tracking-[0.08em] text-fx-ink">
            {profile.name}
          </p>
          <p className="fx-label truncate">
            {[profile.breedGuess, profile.vibe].filter(Boolean).join(" · ") ||
              "profile pending — tap Meet on the camera"}
          </p>
        </div>
      </div>

      {profile.appearance && (
        <p className="text-sm leading-relaxed text-fx-slate">{profile.appearance}</p>
      )}

      {profile.personalityNotes.length > 0 && (
        <ul className="flex flex-col gap-1">
          {profile.personalityNotes.map((n, i) => (
            <li key={i} className="text-sm text-fx-slate">
              · {n}
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-2">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="Teach the translator about her…"
          className="glass-input flex-1"
          data-testid="personality-input"
        />
        <button
          onClick={submit}
          className="btn-secondary !px-4"
          aria-label="Add personality note"
          data-testid="personality-add"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center justify-between border-t border-fx-line pt-3">
        <span className="fx-label">learned vocabulary</span>
        <span className="fx-num text-xs text-fx-ink" data-testid="vocab-count">
          {vocabulary.length}
        </span>
      </div>
    </div>
  );
}
