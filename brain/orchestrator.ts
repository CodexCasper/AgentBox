import { randomUUID } from "node:crypto";
import { createSandbox , destroySandbox } from "../sandbox/setup_sandbox";
import { saveProject, getProject } from "../db/project_db";
import { runAgentLoop } from "../harness/agent_loop";
import { runCommand,readFile } from "../sandbox/exec_commands";
import { uploadFile,downloadFile } from "../db/storage_bucket";

export interface TaskResult{
    projectId: string,
    finalMessage: string,
    files:string[]
}

export interface ProjectFile{
    path: string,
    content: string
}


/**
 * PUBLIC (Slice 1 — Send Message):
 * Provisions a sandbox, runs the AI agent loop, persists generated files
 * and metadata to Neon, and guarantees sandbox teardown.
 */
export async function runCodingTask(
    prompt: string,
): Promise< TaskResult >{

    const projectId = randomUUID();
    const sandboxId = await createSandbox(projectId);

    await saveProject({
        id: projectId,
        prompt,
        final_response: null,
        status: "running",
        file_manifest: []
    });

    try {
        
        const finalMessage = await runAgentLoop(
            prompt,
            sandboxId
        );

        const files = await _listWorkspaceFiles(sandboxId);

        for(const filePath of files){

            const content = await readFile(sandboxId , filePath);
            await uploadFile(projectId,filePath,content);
        }

        await saveProject({
            id:projectId,
            prompt,
            final_response:finalMessage,
            status: "completed",
            file_manifest: files
        });

        return{ projectId , finalMessage , files };
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await saveProject({
            id:projectId,
            prompt,
            final_response:`Error: ${message}`,
            status:"failed",
            file_manifest: [],
        });
        throw error;
    } finally{

        await destroySandbox(sandboxId);
    }
}

/**
 * PUBLIC (Slice 2 — Download Files):
 * Strictly isolated from harness/ and sandbox/.
 * Reads manifest from Postgres and downloads file contents from Object Storage.
 */
export async function getProjectFiles(projectId : string): Promise<ProjectFile[]>{

    const project = await getProject(projectId);
    if(!project){
        throw new Error(`Project not found: ${projectId}`);
    }

    const downloaded: ProjectFile[] = [];
    for(const filePath of project.file_manifest) {
        
        const content = await downloadFile(projectId ,filePath);
        downloaded.push({ path:filePath , content});
    }

    return downloaded;
}



/**
 * PRIVATE (_ prefix): Lists relative file paths inside /workspace.
 */
async function _listWorkspaceFiles(sandboxId: string): Promise<string[]> {
  const result = await runCommand(
    sandboxId,
    "cd /workspace && find . -maxdepth 3 -type f -not -path './node_modules/*'"
  );

  if (!result.stdout) {
    return [];
  }

  return result.stdout
    .split("\n")
    .map((line) => line.trim().replace(/^\.\//, ""))
    .filter((line) => line.length > 0);
}