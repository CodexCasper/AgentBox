import { callLlm, ChatMessage } from "./llm_client";
import { executeTool } from "./execute_tools";

const MAX_ITERATIONS = 20;

const SYSTEM_PROMPT = `You are AgentBox, an expert AI coding assistant running inside an isolated Docker sandbox (/workspace).
Use the provided tools (write_file, read_file, run_command) to create, inspect, and test code.
When the task is complete and verified, respond clearly with a summary and do not call any more tools.`;

/**
 * PUBLIC: Runs the iterative AI agent loop inside a Docker sandbox
 * until the LLM stops requesting tools (or hits MAX_ITERATIONS).
 */
export async function runAgentLoop(
  userPrompt: string,
  sandboxId: string
): Promise<string> {
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: userPrompt },
  ];

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    console.log(`[agent_loop] Iteration ${i + 1}/${MAX_ITERATIONS}...`);

    const response = await callLlm(messages);
    messages.push(response.assistantMessage);

    // Clean exit: the AI didn't request any tools, so the task is done
    if (response.toolCalls.length === 0) {
      return response.textContent;
    }

    // Execute every tool call the AI requested and feed the results back
    for (const call of response.toolCalls) {
      console.log(`[agent_loop] Executing tool: ${call.name}`, call.args);
      const result = await executeTool(sandboxId, call.name, call.args);

      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: result,
      });
    }
  }

  throw new Error(`Agent exceeded maximum loop iterations (${MAX_ITERATIONS})`);
}