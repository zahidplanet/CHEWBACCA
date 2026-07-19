import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;

export function hasAnthropicKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function getAnthropic(): Anthropic {
  if (!client) {
    client = new Anthropic();
  }
  return client;
}

export const TRANSLATOR_MODEL = "claude-opus-4-8";
