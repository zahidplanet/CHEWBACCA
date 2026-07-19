"use client";

import { Mic, MicOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ListeningState } from "@/lib/types";
import type { AudioLive } from "@/hooks/useAudioPipeline";

/**
 * Live listening card. Wears the FLUXE .fx-live-edge running border while
 * genuinely listening — the signature "in progress" treatment.
 */
export function MicMeter({
  state,
  live,
  onStart,
  onStop,
}: {
  state: ListeningState;
  live: AudioLive;
  onStart: () => void;
  onStop: () => void;
}) {
  const listening = state === "listening";
  const levelPct = Math.min(100, Math.round(live.level * 400));
  const dogPct = Math.min(100, Math.round(live.dogScore * 100));

  return (
    <div
      className={cn("glass-card flex flex-col gap-4 p-5", listening && "fx-live-edge")}
      data-testid="mic-meter"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {listening ? (
            <Mic className="h-4 w-4 text-fx-cobalt" />
          ) : (
            <MicOff className="h-4 w-4 text-fx-muted" />
          )}
          <span className="fx-label !text-fx-ink">Ears</span>
          {listening && live.topClass && (
            <span className="fx-label" data-testid="top-class">
              hearing: {live.topClass}
            </span>
          )}
        </div>

        {listening ? (
          <button onClick={onStop} className="btn-secondary !min-h-0 !px-4 !py-2">
            Stop
          </button>
        ) : (
          <button
            onClick={onStart}
            disabled={state === "loading-model" || state === "unsupported"}
            className="btn-primary !min-h-0 !px-5 !py-2.5 disabled:opacity-60"
            data-testid="start-listening"
          >
            {state === "loading-model" ? "Loading ears…" : "Start Listening"}
          </button>
        )}
      </div>

      {listening && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <span className="fx-label w-14 shrink-0">level</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-fx-recessed">
              <div
                className="h-full rounded-full bg-fx-cobalt transition-all duration-150"
                style={{ width: `${levelPct}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="fx-label w-14 shrink-0">dog-ness</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-fx-recessed">
              <div
                className="h-full rounded-full bg-fx-caesar transition-all duration-150"
                style={{ width: `${dogPct}%` }}
              />
            </div>
            <span className="fx-num w-10 text-right text-[10px] text-fx-muted">
              {dogPct}%
            </span>
          </div>
        </div>
      )}

      {state === "error" && (
        <p className="text-xs text-fx-danger">
          Couldn&apos;t open the microphone — check permissions and that you&apos;re on
          HTTPS (or localhost).
        </p>
      )}
      {state === "unsupported" && (
        <p className="text-xs text-fx-danger">
          This browser doesn&apos;t support the audio pipeline. Try Chrome or Safari 16+.
        </p>
      )}
    </div>
  );
}
