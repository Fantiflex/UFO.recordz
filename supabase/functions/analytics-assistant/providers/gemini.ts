import type { LLMProvider, LLMResponse } from "../types.ts";

interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: {
        text?: string;
        thought?: boolean;
      }[];
    };
  }[];
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
    totalTokenCount?: number;
  };
  modelVersion?: string;
}

export class GeminiProvider implements LLMProvider {
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async generateText(prompt: string): Promise<LLMResponse> {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${
      encodeURIComponent(this.model)
    }:generateContent`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": this.apiKey,
      },
      signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [{ text: prompt }],
        }],
        generationConfig: {
          maxOutputTokens: 1024,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini HTTP error: ${response.status}`);
    }

    const result: GeminiResponse = await response.json();

    const answer = result.candidates?.[0]?.content?.parts
      ?.filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .join("")
      .trim();

    if (!answer) {
      throw new Error("Empty Gemini response");
    }

    return {
      provider: "gemini",
      model: result.modelVersion ?? this.model,
      answer,
      usage: {
        inputTokens: result.usageMetadata?.promptTokenCount,
        outputTokens: result.usageMetadata?.candidatesTokenCount,
        reasoningTokens: result.usageMetadata?.thoughtsTokenCount,
        totalTokens: result.usageMetadata?.totalTokenCount,
      },
    };
  }
}
