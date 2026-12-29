import { AGENT_TOOLS } from "./tools";

// Standard chat message shape shared across Gemini, Groq, and OpenRouter
export interface ChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: OpenAIToolCall[];
  tool_call_id?: string;
}

export interface OpenAIToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string; // JSON string from the LLM
  };
}

export interface LlmResponse {
  assistantMessage: ChatMessage;
  textContent: string;
  toolCalls: Array<{
    id: string;
    name: string;
    args: Record<string, unknown>;
  }>;
}

interface ProviderConfig {
  name: string;
  url: string;
  apiKey: string | undefined;
  model: string;
}

/**
 * PRIVATE (_ prefix): Wraps AGENT_TOOLS into the OpenAI-compatible tool format.
 */
function _formatToolsForOpenAI() {
  return AGENT_TOOLS.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }));
}

/**
 * PUBLIC: Calls an LLM with automatic fallback across Gemini -> Groq -> OpenRouter.
 */
export async function callLlm(messages: ChatMessage[]): Promise<LlmResponse> {
  const providers: ProviderConfig[] = [
    {
      name: "Gemini",
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      apiKey: process.env.GEMINI_API_KEY,
      model: "gemini-3.5-flash-lite",
    },
    {
      name: "Groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      apiKey: process.env.GROQ_API_KEY,
      model: "llama-3.3-70b-versatile",
    },
    {
      name: "OpenRouter",
      url: "https://openrouter.ai/api/v1/chat/completions",
      apiKey: process.env.OPENROUTER_API_KEY,
      model: "openrouter/free",
    },
  ];

  const tools = _formatToolsForOpenAI();
  const errors: string[] = [];

  for (const provider of providers) {
    if (!provider.apiKey) {
      errors.push(`${provider.name}: API key missing in .env`);
      continue;
    }

    try {
      const response = await fetch(provider.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${provider.apiKey}`,
        },
        body: JSON.stringify({
          model: provider.model,
          messages,
          tools,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`HTTP ${response.status}: ${errBody}`);
      }

      const data = await response.json();
      const message: ChatMessage = data.choices?.[0]?.message;

      if (!message) {
        throw new Error("Empty response from provider");
      }

      // Parse any tool calls the AI requested
      const toolCalls = (message.tool_calls ?? []).map((tc) => ({
        id: tc.id,
        name: tc.function.name,
        args: JSON.parse(tc.function.arguments || "{}"),
      }));

      const cleanMessage: ChatMessage = {
        role: "assistant",
        content: message.content ?? "",
        ...(message.tool_calls ? { tool_calls: message.tool_calls } : {}),
      };
      
      return {
        assistantMessage: message,
        textContent: message.content ?? "",
        toolCalls,
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(`[llm_client] ${provider.name} failed, trying next... (${msg})`);
      errors.push(`${provider.name}: ${msg}`);
    }
  }

  throw new Error(`All LLM providers failed:\n- ${errors.join("\n- ")}`);
}