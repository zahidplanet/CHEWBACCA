import type { TranslateRequest } from "./types";

/** POST a detection to /api/translate and invoke onChunk per streamed text chunk. */
export async function streamTranslation(
  req: TranslateRequest,
  onChunk: (chunk: string) => void,
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
    signal,
  });

  if (!response.ok || !response.body) {
    throw new Error(`translate failed: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const text = decoder.decode(value, { stream: true });
    if (text) onChunk(text);
  }
  const tail = decoder.decode();
  if (tail) onChunk(tail);
}

/** Compute the time-of-day bucket the vocabulary is keyed on. */
export function timeOfDayBucket(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return "morning" as const;
  if (h >= 12 && h < 17) return "afternoon" as const;
  if (h >= 17 && h < 21) return "evening" as const;
  return "night" as const;
}

export function formatLocalTime(date = new Date()): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
