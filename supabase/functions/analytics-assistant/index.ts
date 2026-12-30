import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { executeTool, ToolInputError } from "./tools.ts";
import { GeminiProvider } from "./providers/gemini.ts";
import type { LLMProvider } from "./types.ts";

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

      // Authorization
      const { data: allowed, error: roleError } = await ctx.supabase.rpc(
        "can_view_analytics",
      );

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
      // Temporary tool testing mode
      const body = await req.json().catch(() => null);

      if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
      ) {
        return Response.json(
          { error: "Invalid request body" },
          { status: 400 },
        );
      }

      if (body.mode === "test_tool") {
        try {
          if (typeof body.tool !== "string") {
            throw new ToolInputError("Tool name is required");
          }

          const result = await executeTool(
            ctx.supabase,
            body.tool,
            body.args ?? {},
          );

          return Response.json({
            success: true,
            tool: body.tool,
            result,
          });

        } catch (error) {
          if (error instanceof ToolInputError) {
            return Response.json(
              { error: error.message },
              { status: 400 },
            );
          }

          return Response.json(
            { error: "Tool execution failed" },
            { status: 500 },
          );
        }
      }
      // LLM configuration
      const apiKey = Deno.env.get("LLM_API_KEY");
      const model = Deno.env.get("LLM_MODEL") ??
        "gemini-3.8-flash";

      const provider = Deno.env.get("LLM_PROVIDER") ??
        "gemini";

      if (!apiKey || provider !== "gemini") {
        return Response.json(
          { error: "Invalid LLM configuration" },
          { status: 500 },
        );
      }

      const llm: LLMProvider = new GeminiProvider(apiKey, model);

      try {
        const result = await llm.generateText(
          "Réponds uniquement : UFO AI Agent operational.",
        );

        return Response.json({
          success: true,
          ...result,
        });
      } catch {
        return Response.json(
          { error: "LLM request failed" },
          { status: 502 },
        );
      }
    },
  ),
};
