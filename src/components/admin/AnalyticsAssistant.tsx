import { useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  tools?: string[];
};

export default function AnalyticsAssistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input = question.trim();

    if (!input || loading) return;

    setError(null);
    setQuestion("");
    setLoading(true);

    setMessages((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        role: "user",
        content: input,
      },
    ]);

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke(
          "analytics-assistant",
          {
            body: {
              mode: "ask",
              question: input,
            },
          },
        );

      if (functionError) {
        throw functionError;
      }

      if (!data?.success || typeof data.answer !== "string") {
        throw new Error("Invalid assistant response");
      }

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.answer,
          tools: Array.isArray(data.executedTools)
            ? data.executedTools
            : [],
        },
      ]);
    } catch {
      setError(
        "L'assistant n'a pas pu répondre. Réessaie dans quelques instants.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className="flex flex-col rounded-xl border border-white/10 bg-black"
    >
      {/* Header */}
      <div className="border-b border-white/10 p-5">
        <h2 className="text-xl font-bold tracking-widest text-[#c8e350]">
          UFO AI
        </h2>

        <p className="mt-1 text-xs text-white/40">
          Analytics Assistant
        </p>
      </div>

      {/* Messages */}
      <div
        className="min-h-[320px] max-h-[600px] overflow-y-auto p-5 space-y-5"
        aria-live="polite"
      >
        {messages.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-white/70">
              Que veux-tu savoir sur les performances du label ?
            </p>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user"
                ? "justify-end"
                : "justify-start"
            }`}
          >
            <div
              className={`max-w-[90%] rounded-xl px-4 py-3 ${
                message.role === "user"
                  ? "bg-[#c8e350]/10 text-[#c8e350]"
                  : "bg-white/5 text-white/90"
              }`}
            >
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {message.content}
              </p>

              {!!message.tools?.length && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {message.tools.map((tool, index) => (
                    <span
                      key={`${tool}-${index}`}
                      className="rounded border border-white/10 px-2 py-1 font-mono text-[10px] text-white/40"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="animate-pulse text-sm text-[#c8e350]">
            Analyse des données en cours...
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-3 border-t border-white/10 p-4"
      >
        <input
          type="text"
          aria-label="Question pour l'assistant UFO"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Interroger les données UFO..."
          maxLength={2000}
          disabled={loading}
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-white/30 focus:border-[#c8e350]/60"
        />

        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="rounded-lg bg-[#c8e350] px-4 py-3 text-sm font-bold text-black transition-opacity disabled:opacity-30"
        >
          Envoyer
        </button>
      </form>
    </section>
  );
}