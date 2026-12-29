import { runCommand , writeFile , readFile } from "../sandbox/exec_commands";

/**
 * PUBLIC: Receives a tool call requested by the LLM and executes it
 * inside the isolated Docker sandbox via sandbox/ public functions.
 */

export async function executeTool(
    sandboxId: string,
    toolName: string,
    args: Record<string, unknown>
): Promise<string> {

    try {
        switch (toolName) {

            case "run_command":{
                const command = String(args.command ?? "");
                const result = await runCommand(sandboxId , command);
                return JSON.stringify(result);
            }

            case "write_file":{
                const filePath = String(args.filePath ?? "");
                const content = String(args.content ?? "");
                return await writeFile(sandboxId , filePath , content);
            }    

            case "read_file":{
                const filePath = String(args.filePath ?? "");
                return await readFile(sandboxId , filePath);
            }
        
            default:
                return `Error: Unknown tool "${toolName}". Available tools: run_command, write_file, read_file.`;
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return `Tool execution failed for "${toolName}": ${message}`;
    }
}