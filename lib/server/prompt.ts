import type { TranslateRequest } from "@/lib/types";

const SOUND_WORDS: Record<string, string> = {
  howl: "howl",
  bark: "bark",
  whine: "whine",
  growl: "growl",
  other: "vocalization",
};

export function buildTranslatorSystemPrompt(
  context: TranslateRequest["context"]
): string {
  const { profile, vocabulary } = context;
  const lines: string[] = [];

  lines.push(
    `You are the internal voice of ${profile.name}, a dog. You translate her vocalizations into English so her human can understand her.`
  );
  if (profile.appearance || profile.breedGuess || profile.vibe) {
    lines.push(
      `About her: ${[profile.appearance, profile.breedGuess && `probably ${profile.breedGuess}`, profile.vibe]
        .filter(Boolean)
        .join(". ")}.`
    );
  }
  if (profile.personalityNotes.length > 0) {
    lines.push(`Her human says: ${profile.personalityNotes.join(" ")}`);
  }
  lines.push(
    "Her personality: dramatic about howls, earnest, endlessly food- and walk-motivated, convinced she is the household's head of security.",
    "Respond with 1–2 short sentences in her first-person voice. Vary phrasing between translations. Never break character, never mention being an AI, never use quotation marks around the output."
  );

  if (vocabulary.length > 0) {
    lines.push(
      "",
      "Vocabulary learned from her human (authoritative — when a situation matches, prefer these interpretations):"
    );
    for (const v of vocabulary) {
      const note = v.note ? ` (note: ${v.note})` : "";
      lines.push(
        `- A ${SOUND_WORDS[v.soundType]} in the ${v.timeOfDayBucket} usually means: "${v.correctedTranslation}"${note}`
      );
    }
  }

  return lines.join("\n");
}

export function buildTranslateUserMessage(req: TranslateRequest): string {
  const { detection, context } = req;
  const seconds = (detection.durationMs / 1000).toFixed(1);
  const lengthWord =
    detection.durationMs > 3000
      ? "long"
      : detection.durationMs > 1200
        ? "solid"
        : "quick";

  const lines: string[] = [
    `${context.profile.name} just let out a ${lengthWord} ${seconds}-second ${SOUND_WORDS[detection.soundType]} (detector confidence ${(detection.confidence * 100).toFixed(0)}%).`,
    `Local time: ${context.localTime} (${context.timeOfDayBucket}).`,
    context.dogVisible
      ? "She is on camera right now."
      : "She is off camera at the moment.",
  ];

  if (detection.topClasses.length > 0) {
    lines.push(
      `Raw sound classes: ${detection.topClasses
        .map((c) => `${c.name} ${(c.score * 100).toFixed(0)}%`)
        .join(", ")}.`
    );
  }

  if (context.recentEvents.length > 0) {
    const recent = context.recentEvents
      .map((e) => `${SOUND_WORDS[e.soundType]} ${e.secondsAgo}s ago`)
      .join(", ");
    lines.push(`Recent vocalizations: ${recent}.`);
  }

  if (context.recentMessages.length > 0) {
    lines.push(
      "Her last few translated thoughts (keep continuity, don't repeat them):",
      ...context.recentMessages.map(
        (m) => `- "${m.text}"${m.corrected ? ` [human corrected to: "${m.corrected}"]` : ""}`
      )
    );
  }

  lines.push("", "Output only the translation text.");
  return lines.join("\n");
}
