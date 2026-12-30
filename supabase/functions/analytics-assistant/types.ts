export interface LLMUsage {
  inputTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
}

export interface LLMResponse {
  provider: string;
  model: string;
  answer: string;
  usage?: LLMUsage;
}

export interface LLMProvider {
  generateText(prompt: string): Promise<LLMResponse>;

  createToolSession(
    prompt: string,
    tools: ToolDefinition[],
  ): LLMSession;
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface ToolCall {
  id?: string;
  name: string;
  args: unknown;
}

export interface ToolResult {
  call: ToolCall;
  output: Record<string, unknown>;
}

export type LLMStep =
  | {
    type: "tool_calls";
    calls: ToolCall[];
  }
  | {
    type: "answer";
    answer: string;
    model: string;
  };

export interface LLMSession {
  next(results?: ToolResult[]): Promise<LLMStep>;
}
