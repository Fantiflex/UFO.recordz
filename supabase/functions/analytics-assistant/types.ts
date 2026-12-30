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
}
