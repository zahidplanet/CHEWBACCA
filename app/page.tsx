"use client";

import { Suspense, useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Detection, SoundType, VocabularyEntry } from "@/lib/types";
import { timeOfDayBucket } from "@/lib/translateClient";
import { useChewMemory } from "@/hooks/useChewMemory";
import { useTranslator } from "@/hooks/useTranslator";
import { useCamera } from "@/hooks/useCamera";
import { useDogDetector } from "@/hooks/useDogDetector";
import { useAudioPipeline } from "@/hooks/useAudioPipeline";
import { useDemoMode } from "@/hooks/useDemoMode";
import { CameraPanel } from "@/components/CameraPanel";
import { ChatPanel } from "@/components/ChatPanel";
import { DemoControls } from "@/components/DemoControls";
import { MicMeter } from "@/components/MicMeter";
import { ProfileCard } from "@/components/ProfileCard";
import { StatusBar } from "@/components/StatusBar";
import { ThemeToggle } from "@/components/ThemeToggle";

function ChewbaccaApp() {
  const params = useSearchParams();
  const demo = params.get("demo") === "1";
  const mock = params.get("mock") === "1";

  const memory = useChewMemory();
  const { translate } = useTranslator(memory, mock);

  const camera = useCamera();
  const { sighting, dogVisible } = useDogDetector(camera.videoRef, camera.cameraOn);

  const handleDetection = useCallback(
    (partial: Omit<Detection, "id" | "dogVisible" | "demo">) => {
      void translate({
        ...partial,
        id: crypto.randomUUID(),
        dogVisible,
      });
    },
    [translate, dogVisible]
  );
  const audio = useAudioPipeline(handleDetection);

  const handleDemoDetection = useCallback(
    (detection: Detection) => void translate(detection),
    [translate]
  );
  const { simulate } = useDemoMode(handleDemoDetection);

  const [meetBusy, setMeetBusy] = useState(false);
  const meet = useCallback(async () => {
    const dataUrl = camera.captureFrame();
    if (!dataUrl) return;
    setMeetBusy(true);
    try {
      const response = await fetch("/api/meet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: dataUrl.split(",")[1] ?? "",
          dogName: memory.profile.name,
          mock: mock || undefined,
        }),
      });
      if (!response.ok) return;
      const data = (await response.json()) as {
        appearance?: string;
        breedGuess?: string;
        vibe?: string;
      };
      memory.updateProfile({ ...data, photoDataUrl: dataUrl });
      memory.addMessage({
        id: crypto.randomUUID(),
        role: "system",
        text: `profile updated — ${data.vibe ?? "noted"}`,
        createdAt: Date.now(),
      });
    } finally {
      setMeetBusy(false);
    }
  }, [camera, memory, mock]);

  const handleCorrect = useCallback(
    (messageId: string, corrected: string, note: string) => {
      const message = memory.messages.find((m) => m.id === messageId);
      if (!message) return;
      const entry: VocabularyEntry = {
        id: crypto.randomUUID(),
        soundType: (message.soundType ?? "other") as SoundType,
        timeOfDayBucket: timeOfDayBucket(new Date(message.createdAt)),
        originalTranslation: message.text,
        correctedTranslation: corrected,
        note: note || undefined,
        createdAt: Date.now(),
        useCount: 0,
      };
      memory.addVocabulary(entry, messageId);
    },
    [memory]
  );

  const addPersonalityNote = useCallback(
    (note: string) => {
      memory.updateProfile({
        personalityNotes: [...memory.profile.personalityNotes, note],
      });
    },
    [memory]
  );

  return (
    <div className="noise-overlay relative flex min-h-screen flex-col">
      <nav className="nav-glass sticky top-0 z-50">
        <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between px-6 md:px-10">
          <div className="flex items-baseline gap-4">
            <span className="font-sans text-base font-medium tracking-[0.30em] text-fx-ink">
              CHEWBACCA
            </span>
            <span className="fx-label hidden sm:inline">dog · translated live</span>
          </div>
          <ThemeToggle />
        </div>
      </nav>

      <main className="ambient-mesh mx-auto grid w-full max-w-[1400px] flex-1 gap-6 p-6 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] md:p-10">
        <div className="flex min-h-0 flex-col gap-6">
          <StatusBar
            listening={audio.state}
            cameraOn={camera.cameraOn}
            dogVisible={dogVisible}
            demo={demo}
          />
          <CameraPanel
            videoRef={camera.videoRef}
            cameraOn={camera.cameraOn}
            sighting={sighting}
            dogName={memory.profile.name}
            demo={demo}
            onToggleCamera={camera.cameraOn ? camera.stop : camera.start}
            onMeet={meet}
            meetBusy={meetBusy}
          />
          <MicMeter
            state={audio.state}
            live={audio.live}
            onStart={audio.start}
            onStop={audio.stop}
          />
          {demo && <DemoControls onSimulate={simulate} />}
          <div className="hidden md:block">
            <ProfileCard
              profile={memory.profile}
              vocabulary={memory.vocabulary}
              onAddNote={addPersonalityNote}
            />
          </div>
        </div>

        <div className="flex min-h-[60vh] flex-col gap-6 md:min-h-0">
          <ChatPanel
            messages={memory.messages}
            dogName={memory.profile.name}
            onCorrect={handleCorrect}
          />
          <div className="md:hidden">
            <ProfileCard
              profile={memory.profile}
              vocabulary={memory.vocabulary}
              onAddNote={addPersonalityNote}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ChewbaccaApp />
    </Suspense>
  );
}
