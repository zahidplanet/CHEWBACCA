"use client";

import { useCallback, useRef } from "react";
import type { ChatMessage, Detection, RecentEvent, TranslateRequest } from "@/lib/types";
import {
  MAX_RECENT_EVENTS,
  MAX_RECENT_MESSAGES_IN_PROMPT,
  MAX_VOCABULARY_IN_PROMPT,
} from "@/lib/constants";
import {
  formatLocalTime,
  streamTranslation,
  timeOfDayBucket,
} from "@/lib/translateClient";
import type { ChewMemory } from "./useChewMemory";

/**
 * Turns a Detection into a streaming chat bubble.
 * Also remembers every event (including cooldown-suppressed ones fed via
 * recordEvent) so the prompt can say "second whine in 3 minutes".
 */
export function useTranslator(memory: ChewMemory, mock: boolean) {
  const recentEventsRef = useRef<{ detection: Detection; at: number }[]>([]);
  // memory changes every render; keep a ref so translate() can be stable
  const memoryRef = useRef(memory);
  memoryRef.current = memory;

  const recordEvent = useCallback((detection: Detection) => {
    const events = recentEventsRef.current;
    events.push({ detection, at: Date.now() });
    if (events.length > MAX_RECENT_EVENTS * 2) {
      events.splice(0, events.length - MAX_RECENT_EVENTS * 2);
    }
  }, []);

  const translate = useCallback(
    async (detection: Detection) => {
      const mem = memoryRef.current;
      const now = Date.now();

      const recentEvents: RecentEvent[] = recentEventsRef.current
        .filter((e) => e.detection.id !== detection.id)
        .slice(-MAX_RECENT_EVENTS)
        .map((e) => ({
          soundType: e.detection.soundType,
          secondsAgo: Math.round((now - e.at) / 1000),
          durationMs: e.detection.durationMs,
        }));
      recordEvent(detection);

      const bucket = timeOfDayBucket();
      const vocabulary = [...mem.vocabulary]
        .sort((a, b) => {
          // same-context entries first, then most-used, then newest
          const aMatch =
            (a.soundType === detection.soundType ? 2 : 0) +
            (a.timeOfDayBucket === bucket ? 1 : 0);
          const bMatch =
            (b.soundType === detection.soundType ? 2 : 0) +
            (b.timeOfDayBucket === bucket ? 1 : 0);
          if (aMatch !== bMatch) return bMatch - aMatch;
          if (a.useCount !== b.useCount) return b.useCount - a.useCount;
          return b.createdAt - a.createdAt;
        })
        .slice(0, MAX_VOCABULARY_IN_PROMPT);

      const recentMessages = mem.messages
        .filter((m) => m.role === "dog" && !m.streaming && m.text)
        .slice(-MAX_RECENT_MESSAGES_IN_PROMPT)
        .map((m) => {
          const corrected = m.correctedByEntryId
            ? mem.vocabulary.find((v) => v.id === m.correctedByEntryId)
                ?.correctedTranslation
            : undefined;
          return { text: m.text, corrected };
        });

      const message: ChatMessage = {
        id: crypto.randomUUID(),
        role: "dog",
        text: "",
        detectionId: detection.id,
        soundType: detection.soundType,
        confidence: detection.confidence,
        durationMs: detection.durationMs,
        createdAt: now,
        streaming: true,
      };
      mem.addMessage(message);
      if (vocabulary.length > 0) {
        mem.bumpVocabularyUse(vocabulary.map((v) => v.id));
      }

      const request: TranslateRequest = {
        detection: {
          soundType: detection.soundType,
          confidence: detection.confidence,
          durationMs: detection.durationMs,
          timestamp: detection.timestamp,
          topClasses: detection.topClasses,
        },
        context: {
          localTime: formatLocalTime(),
          timeOfDayBucket: bucket,
          dogVisible: detection.dogVisible,
          recentEvents,
          profile: mem.profile,
          vocabulary,
          recentMessages,
        },
        mock: mock ? true : undefined,
      };

      try {
        await streamTranslation(request, (chunk) => {
          memoryRef.current.appendChunk(message.id, chunk);
        });
      } catch {
        memoryRef.current.setMessageText(
          message.id,
          "*mysterious woo* (translator offline)"
        );
      } finally {
        memoryRef.current.finishStream(message.id);
      }
    },
    [mock, recordEvent]
  );

  return { translate, recordEvent };
}
