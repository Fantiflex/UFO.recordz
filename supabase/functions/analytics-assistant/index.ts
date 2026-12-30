import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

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

export default {
  fetch: withSupabase(
    { auth: "user" },
    async (req, ctx) => {
      if (req.method !== "POST") {
        return Response.json(
          { error: "Method not allowed" },
          { status: 405 },
        );
      }

      // Vérification des permissions
      const { data: allowed, error: roleError } =
        await ctx.supabase.rpc("can_view_analytics");

      if (roleError) {
        return Response.json(
          { error: "Unable to verify permissions" },
          { status: 500 },
        );
      }

      if (allowed !== true) {
        return Response.json(
          { error: "Access denied" },
          { status: 403 },
        );
      }

      // Configuration du LLM
      const apiKey = Deno.env.get("LLM_API_KEY");
      const model = Deno.env.get("LLM_MODEL") ??
        "gemini-3.8-flash";

      if (!apiKey) {
        return Response.json(
          { error: "LLM configuration missing" },
          { status: 500 },
        );
      }

      const endpoint =
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          signal: AbortSignal.timeout(30_000),
          body: JSON.stringify({
            contents: [{
              role: "user",
              parts: [{
                text: "Réponds uniquement : UFO AI Agent operational.",
              }],
            }],
            generationConfig: {
              maxOutputTokens: 1024,
            },
          }),
        });

        if (!response.ok) {
          console.error("Gemini HTTP status:", response.status);

          return Response.json(
            { error: "LLM request failed" },
            { status: 502 },
          );
        }

        const result: GeminiResponse = await response.json();

        const answer = result.candidates?.[0]?.content?.parts
          ?.filter((part) => !part.thought)
          .map((part) => part.text ?? "")
          .join("")
          .trim();

        if (!answer) {
          return Response.json(
            { error: "Empty LLM response" },
            { status: 502 },
          );
        }

        return Response.json({
          success: true,
          provider: "gemini",
          model: result.modelVersion ?? model,
          answer,
          usage: result.usageMetadata,
        });

      } catch {
        return Response.json(
          { error: "Unable to reach Gemini" },
          { status: 502 },
        );
      }
    },
  ),
};