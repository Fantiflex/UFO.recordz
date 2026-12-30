import type {
  LLMProvider,
  ToolCall,
  ToolDefinition,
  ToolResult,
} from "./types.ts";

export async function runAgent(
  llm: LLMProvider,
  question: string,
  tools: ToolDefinition[],
  execute: (call: ToolCall) => Promise<Record<string, unknown>>,
) {
  const session = llm.createToolSession(question, tools);

  const executedTools: string[] = [];
  const maxIterations = 4;
  const maxToolCalls = 5;

  let results: ToolResult[] | undefined;

  for (let i = 0; i < maxIterations; i++) {
    const step = await session.next(results);

    if (step.type === "answer") {
      return {
        answer: step.answer,
        model: step.model,
        executedTools,
        iterations: i + 1,
      };
    }

    if (
      executedTools.length + step.calls.length > maxToolCalls
    ) {
      throw new Error("Maximum tool calls exceeded");
    }

    results = [];

    for (const call of step.calls) {
        console.log("Requested tool:", JSON.stringify(call.name));
      const output = await execute(call);

      executedTools.push(call.name);

      results.push({
        call,
        output,
      });
    }
  }

  throw new Error("Maximum agent iterations exceeded");
}