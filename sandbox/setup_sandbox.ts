import Docker from "dockerode";

const docker = new Docker();

const BASE_IMAGE = "node:20-slim";
const MEMORY_LIMIT_BYTES = 512 * 1024 * 1024;
const NANO_CPUS = 1_000_000_000;
const PIDS_LIMIT = 128;

/**
 * PUBLIC: Creates and starts a temporary Docker container for one task.
 * Returns the container ID (the "sandboxId" handle).
 */
export async function createSandbox(projectId: string): Promise<string> {
    await _ensureImageExists(BASE_IMAGE);

    const container = await docker.createContainer({
      Image: BASE_IMAGE,
      name: `agentbox-${projectId}`,
      Cmd: ["tail", "-f", "/dev/null"],
      WorkingDir: "/workspace",
      HostConfig: {
        Memory: MEMORY_LIMIT_BYTES,
        NanoCpus: NANO_CPUS,
        PidsLimit: PIDS_LIMIT,
      },
    });

    await container.start();
    return container.id;
}

/**
 * PUBLIC: Stops and force-removes the container so nothing is left running.
 */
export async function destroySandbox(sandboxId: string): Promise<void> {
    const container = await docker.getContainer(sandboxId);

    try {
        await container.remove({ force : true });
    } catch (error) {
        console.error(`Failed to remove sandbox ${sandboxId}` , error);
    }
}

/**
 * PRIVATE (_ prefix): Internal helper to pull the Docker image if you don't have it yet.
 */
async function _ensureImageExists(imageName: string): Promise<void> {

  try {
    await docker.getImage(imageName).inspect();

  } catch {

    await new Promise<void>((resolve, reject) => {
      docker.pull(imageName, (err: Error | null, stream: NodeJS.ReadableStream) => {
        if (err) return reject(err);
        
        docker.modem.followProgress(stream, (doneErr: Error | null) => {
          if (doneErr) return reject(doneErr);
          resolve();
        });
      });
    });
  }
}