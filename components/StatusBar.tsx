"use client";

import { cn } from "@/lib/utils";
import type { ListeningState } from "@/lib/types";

const STATE_COPY: Record<ListeningState, { label: string; dot: string }> = {
  idle: { label: "standing by", dot: "bg-fx-muted" },
  "loading-model": { label: "loading ears", dot: "status-pending" },
  listening: { label: "listening", dot: "status-active" },
  error: { label: "mic unavailable", dot: "status-alert" },
  unsupported: { label: "browser unsupported", dot: "status-alert" },
};

export function StatusBar({
  listening,
  cameraOn,
  dogVisible,
  demo,
}: {
  listening: ListeningState;
  cameraOn: boolean;
  dogVisible: boolean;
  demo: boolean;
}) {
  const audio = STATE_COPY[listening];

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2" data-testid="status-bar">
      <span className="flex items-center gap-2">
        <span className={cn("h-2 w-2 rounded-full", audio.dot)} />
        <span className="fx-label" data-testid="audio-status">{audio.label}</span>
      </span>
      <span className="flex items-center gap-2">
        <span
          className={cn(
            "h-2 w-2 rounded-full",
            cameraOn ? "status-active" : "bg-fx-muted"
          )}
        />
        <span className="fx-label">{cameraOn ? "camera live" : "camera off"}</span>
      </span>
      {cameraOn && (
        <span className="flex items-center gap-2">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              dogVisible ? "status-active" : "bg-fx-muted"
            )}
          />
          <span className="fx-label">
            {dogVisible ? "dog identified" : "no dog in frame"}
          </span>
        </span>
      )}
      {demo && <span className="fx-label !text-fx-cobalt">demo</span>}
    </div>
  );
}
