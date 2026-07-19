"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ClassScore, Detection, ListeningState } from "@/lib/types";
import {
  YAMNET_SAMPLE_RATE,
  YAMNET_TICK_MS,
  YAMNET_WINDOW_SAMPLES,
} from "@/lib/constants";
import { resampleTo, rms } from "@/lib/audio/resampler";
import { RingBuffer } from "@/lib/audio/ringBuffer";
import { DetectionMachine } from "@/lib/audio/detectionMachine";
import { classify, loadYamnet } from "@/lib/yamnet";

export interface AudioLive {
  /** current combined dog-score (0–1) */
  dogScore: number;
  /** current window RMS (0–~1) */
  level: number;
  /** top raw YAMNet class name right now */
  topClass: string | null;
}

/**
 * mic → AudioWorklet → resample to 16kHz → ring buffer → YAMNet every 500ms
 * → DetectionMachine → onDetection (one event per vocalization).
 *
 * start() must be called from a user gesture (iOS requires it to resume the
 * AudioContext).
 */
export function useAudioPipeline(
  onDetection: (
    detection: Omit<Detection, "id" | "dogVisible" | "demo">
  ) => void
) {
  const [state, setState] = useState<ListeningState>("idle");
  const [live, setLive] = useState<AudioLive>({
    dogScore: 0,
    level: 0,
    topClass: null,
  });

  const contextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workletRef = useRef<AudioWorkletNode | null>(null);
  const intervalRef = useRef<number | null>(null);
  const onDetectionRef = useRef(onDetection);
  onDetectionRef.current = onDetection;

  const stop = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    workletRef.current?.port.close();
    workletRef.current?.disconnect();
    workletRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    contextRef.current?.close().catch(() => {});
    contextRef.current = null;
    setState("idle");
    setLive({ dogScore: 0, level: 0, topClass: null });
  }, []);

  useEffect(() => stop, [stop]);

  const start = useCallback(async () => {
    if (contextRef.current) return;

    if (
      typeof window === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof AudioWorkletNode === "undefined"
    ) {
      setState("unsupported");
      return;
    }

    setState("loading-model");
    try {
      // create + resume inside the user gesture (iOS)
      const context = new AudioContext();
      contextRef.current = context;
      await context.resume();

      // load the model while we wire the mic
      const modelReady = loadYamnet();

      // processing off — echo cancellation / noise suppression mangle howls
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;

      await context.audioWorklet.addModule("/worklets/pcm-processor.js");
      const source = context.createMediaStreamSource(stream);
      const worklet = new AudioWorkletNode(context, "pcm-processor", {
        numberOfInputs: 1,
        numberOfOutputs: 0,
      });
      workletRef.current = worklet;
      source.connect(worklet);

      const ring = new RingBuffer(YAMNET_WINDOW_SAMPLES);
      worklet.port.onmessage = (event: MessageEvent<Float32Array>) => {
        ring.push(resampleTo(event.data, context.sampleRate, YAMNET_SAMPLE_RATE));
      };

      await modelReady;
      setState("listening");

      const machine = new DetectionMachine();
      let busy = false;
      intervalRef.current = window.setInterval(async () => {
        if (busy || !ring.full || document.hidden) return;
        busy = true;
        try {
          const window16k = ring.snapshot();
          const level = rms(window16k);
          const { soundScores, topClasses } = await classify(window16k);
          const result = machine.tick({
            soundScores,
            topClasses,
            rms: level,
            now: Date.now(),
          });
          setLive({
            dogScore: result.dogScore,
            level,
            topClass: pickTop(topClasses),
          });
          if (result.detection) {
            onDetectionRef.current(result.detection);
          }
        } catch (err) {
          console.error("audio tick failed", err);
        } finally {
          busy = false;
        }
      }, YAMNET_TICK_MS);
    } catch (err) {
      console.error("audio start failed", err);
      stop();
      setState("error");
    }
  }, [stop]);

  return { state, live, start, stop };
}

function pickTop(topClasses: ClassScore[]): string | null {
  const top = topClasses[0];
  if (!top || top.score < 0.1) return null;
  return top.name;
}
