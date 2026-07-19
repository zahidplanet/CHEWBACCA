import type { NextRequest } from "next/server";
import {
  getAnthropic,
  hasAnthropicKey,
  TRANSLATOR_MODEL,
} from "@/lib/server/anthropic";

export const runtime = "nodejs";

interface MeetRequest {
  /** base64 JPEG without the data: prefix */
  imageBase64: string;
  dogName: string;
  mock?: boolean;
}

const MOCK_MEET = {
  appearance: "A magnificent floof with expressive eyebrows and strong opinions",
  breedGuess: "wookiee mix",
  vibe: "chaotic good",
};

export async function POST(request: NextRequest) {
  let body: MeetRequest;
  try {
    body = (await request.json()) as MeetRequest;
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }

  if (body.mock || !hasAnthropicKey() || !body.imageBase64) {
    return Response.json(MOCK_MEET);
  }

  try {
    const anthropic = getAnthropic();
    const response = await anthropic.messages.create({
      model: TRANSLATOR_MODEL,
      max_tokens: 300,
      output_config: {
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: {
              appearance: {
                type: "string",
                description:
                  "One warm, fond sentence describing how the dog looks",
              },
              breedGuess: {
                type: "string",
                description: "Best guess at breed or mix, casual phrasing",
              },
              vibe: {
                type: "string",
                description: "Two or three words capturing her energy",
              },
            },
            required: ["appearance", "breedGuess", "vibe"],
            additionalProperties: false,
          },
        },
      },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/jpeg",
                data: body.imageBase64,
              },
            },
            {
              type: "text",
              text: `This is ${body.dogName}, a dog whose howls this app translates. Describe her for her profile. If there is no dog visible, describe whatever is there with gentle humor as if it might secretly be a dog.`,
            },
          ],
        },
      ],
    });

    const text = response.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return Response.json(MOCK_MEET);
    return Response.json(JSON.parse(text.text));
  } catch (err) {
    console.error("meet error", err);
    return Response.json(MOCK_MEET);
  }
}
