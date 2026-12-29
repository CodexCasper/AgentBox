/**
 * PUBLIC: Defines the schema (the "menu") of tools the AI agent is allowed to call.
 * Each tool maps directly to a function inside sandbox/exec_commands.ts.
 */
export const AGENT_TOOLS = [
    {
        name: "run_command",
        description: "Runs a shell command inside the isolated Docker sandbox (/workspace) and returns stdout, stderr, and exitCode.",
        parameters:{
            type:"object",
            properties: {
                command: {
                    type: "string",
                    description: "The shell command to execute (e.g., 'ls', 'node hello.js', 'npm install').",
                },
            },
            required: ["command"],
        },
    },
    {
        name:"write_file",
        description: "Creates or overwrites a file inside /workspace in the Docker sandbox.",
        parameters:{
            type:"object",
            properties:{
                filePath:{
                    type: "string",
                    description: "Relative path inside /workspace (e.g., 'index.js' or 'src/app.ts').",
                },
                content:{
                    type: "string",
                    description: "The full text content to write into the file.",
                },
            },
            required:["filePath" , "content"],
        },
    },
    {
        name:"read_file",
        description:"Reads and returns the text content of a file inside /workspace in the Docker sandbox.",
        parameters:{
            type:"object",
            properties:{
                filePath:{
                    type:"string",
                    description: "Relative path inside /workspace to read (e.g., 'hello.js').",
                },
            },
            required:["filePath"],
        },
    },
] as const;


// A tiny TypeScript type describing a tool call request coming back from the LLM
export interface ToolCall {
    name: string;
    args: Record<string , unknown>;
}