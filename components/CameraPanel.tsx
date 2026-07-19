"use client";

import type { RefObject } from "react";
import { Camera, CameraOff, Sparkles } from "lucide-react";
import type { DogSighting } from "@/lib/cocoSsd";
import { DogOverlay } from "./DogOverlay";

export function CameraPanel({
  videoRef,
  cameraOn,
  sighting,
  dogName,
  demo,
  onToggleCamera,
  onMeet,
  meetBusy,
}: {
  videoRef: RefObject<HTMLVideoElement>;
  cameraOn: boolean;
  sighting: DogSighting | null;
  dogName: string;
  demo: boolean;
  onToggleCamera: () => void;
  onMeet: () => void;
  meetBusy: boolean;
}) {
  return (
    <section className="glass-card flex flex-col overflow-hidden">
      <header className="flex items-center justify-between border-b border-fx-line px-5 py-4">
        <div className="flex items-center gap-3">
          <Camera className="h-4 w-4 text-fx-cobalt" />
          <span className="fx-label !text-fx-ink">Dog cam</span>
        </div>
        <div className="flex items-center gap-2">
          {cameraOn && (
            <button
              onClick={onMeet}
              disabled={meetBusy}
              className="btn-ghost !min-h-0 !px-3 !py-2 disabled:opacity-50"
              title={`Snapshot ${dogName} and refresh her profile`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {meetBusy ? "Meeting…" : `Meet ${dogName}`}
            </button>
          )}
          <button
            onClick={onToggleCamera}
            className="btn-ghost !min-h-0 !px-3 !py-2"
            data-testid="camera-toggle"
          >
            {cameraOn ? (
              <CameraOff className="h-3.5 w-3.5" />
            ) : (
              <Camera className="h-3.5 w-3.5" />
            )}
            {cameraOn ? "Stop" : "Camera"}
          </button>
        </div>
      </header>

      <div className="relative aspect-video bg-fx-recessed">
        {/* video element always mounted so the stream can attach */}
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
          style={{ display: cameraOn ? "block" : "none" }}
        />
        {cameraOn ? (
          <DogOverlay videoRef={videoRef} sighting={sighting} dogName={dogName} />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <CameraOff className="h-6 w-6 text-fx-muted" />
            <span className="fx-label">
              {demo ? "camera off — demo mode" : "camera off"}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
