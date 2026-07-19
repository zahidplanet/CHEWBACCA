"use client";

import { useCallback } from "react";
import type { Detection, SoundType } from "@/lib/types";

const DEMO_CLASSES: Record<SoundType, string> = {
  howl: "Howl",
  bark: "Bark",
  whine: "Whimper (dog)",
  growl: "Growling",
  other: "Dog",
};

/** Synthesizes plausible detections so the whole flow runs without a dog. */
export function useDemoMode(onDetection: (detection: Detection) => void) {
  const simulate = useCallback(
    (soundType: SoundType) => {
      const confidence = 0.65 + Math.random() * 0.25;
      const durationMs = Math.round(1500 + Math.random() * 3500);
      onDetection({
        id: crypto.randomUUID(),
        soundType,
        topClasses: [
          { name: DEMO_CLASSES[soundType], score: confidence },
          { name: "Animal", score: confidence * 0.8 },
          { name: "Domestic animals, pets", score: confidence * 0.7 },
        ],
        confidence,
        durationMs,
        timestamp: Date.now(),
        // demo events always count as on-camera
        dogVisible: true,
        demo: true,
      });
    },
    [onDetection]
  );

  return { simulate };
}
