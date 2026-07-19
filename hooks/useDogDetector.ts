"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { detectDog, loadDogModel, type DogSighting } from "@/lib/cocoSsd";
import { DOG_DETECT_INTERVAL_MS, DOG_VISIBLE_TTL_MS } from "@/lib/constants";

/**
 * coco-ssd loop at ~5fps with an in-flight guard.
 * "visible" smooths over frame-to-frame flicker with a short TTL.
 */
export function useDogDetector(
  videoRef: RefObject<HTMLVideoElement>,
  enabled: boolean
) {
  const [sighting, setSighting] = useState<DogSighting | null>(null);
  const [dogVisible, setDogVisible] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      setSighting(null);
      setDogVisible(false);
      return;
    }

    let cancelled = false;
    let lastSeenAt = 0;

    const interval = window.setInterval(async () => {
      if (busyRef.current || document.hidden) return;
      const video = videoRef.current;
      if (!video || video.videoWidth === 0) return;

      busyRef.current = true;
      try {
        const model = await loadDogModel();
        if (cancelled) return;
        const result = await detectDog(model, video);
        if (cancelled) return;
        if (result) {
          lastSeenAt = result.at;
          setSighting(result);
          setDogVisible(true);
        } else if (Date.now() - lastSeenAt > DOG_VISIBLE_TTL_MS) {
          setSighting(null);
          setDogVisible(false);
        }
      } catch {
        // model load/inference failure — leave state as-is, retry next tick
      } finally {
        busyRef.current = false;
      }
    }, DOG_DETECT_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [enabled, videoRef]);

  return { sighting, dogVisible };
}
