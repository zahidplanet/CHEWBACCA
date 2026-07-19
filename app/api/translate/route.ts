import type { NextRequest } from "next/server";
import type { SoundType, TranslateRequest } from "@/lib/types";
import {
  getAnthropic,
  hasAnthropicKey,
  TRANSLATOR_MODEL,
} from "@/lib/server/anthropic";
import {
  buildTranslatorSystemPrompt,
  buildTranslateUserMessage,
} from "@/lib/server/prompt";

export const runtime = "nodejs";

const MOCK_LINES: Record<SoundType, string[]> = {
  howl: [
    "AWOOOOO! I have important news and the whole street deserves to hear it.",
    "The song of my people. You're welcome.",
    "Something moved three houses down. I am handling it vocally.",
  ],
  bark: [
    "Intruder alert! ...Okay it was a leaf. Standing down.",
    "Door! Door! There is a DOOR situation!",
    "I said what I said.",
  ],
  whine: [
    "It has been roughly one thousand years since dinner.",
    "The ball rolled under the couch and this is now a crisis.",
    "I simply require attention. Immediately.",
  ],
  growl: [
    "I don't trust that vacuum and I never will.",
    "Back away from my bone. This is a formal warning.",
  ],
  other: [
    "*mysterious woo* — even I don't know what I meant by that.",
    "Just checking my voice still works. It does.",
  ],
};

function pickMockLine(soundType: SoundType, seed: number): string {
  const lines = MOCK_LINES[soundType] ?? MOCK_LINES.other;
  return lines[seed % lines.length];
}

/** Stream a canned line word-by-word so the UI's streaming path is exercised. */
function mockStream(text: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const words = text.split(" ");
  return new ReadableStream({
    async start(controller) {
      for (let i = 0; i < words.length; i++) {
        controller.enqueue(encoder.encode(i === 0 ? words[i] : ` ${words[i]}`));
        await new Promise((r) => setTimeout(r, 40));
      }
      controller.close();
    },
  });
}

export async function POST(request: NextRequest) {
  let body: TranslateRequest;
  try {
    body = (await request.json()) as TranslateRequest;
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const soundType = body.detection?.soundType ?? "other";
  const textHeaders = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  };

  if (body.mock || !hasAnthropicKey()) {
    const line = pickMockLine(soundType, body.detection?.timestamp ?? 0);
    return new Response(mockStream(line), { headers: textHeaders });
  }

  try {
    const anthropic = getAnthropic();
    const stream = anthropic.messages.stream({
      model: TRANSLATOR_MODEL,
      max_tokens: 300,
      output_config: { effort: "low" },
      system: buildTranslatorSystemPrompt(body.context),
      messages: [
        { role: "user", content: buildTranslateUserMessage(body) },
      ],
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      start(controller) {
        stream.on("text", (delta) => {
          controller.enqueue(encoder.encode(delta));
        });
        stream.on("end", () => controller.close());
        stream.on("error", (err) => {
          console.error("translate stream error", err);
          controller.enqueue(
            encoder.encode("*mysterious woo* (translator offline)")
          );
          controller.close();
        });
      },
      cancel() {
        stream.abort();
      },
    });

    return new Response(readable, { headers: textHeaders });
  } catch (err) {
    console.error("translate error", err);
    return new Response(mockStream("*mysterious woo* (translator offline)"), {
      headers: textHeaders,
    });
  }
}
