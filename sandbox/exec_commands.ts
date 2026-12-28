import Docker from "dockerode";

const docker = new Docker();
const COMMAND_TIMEOUT_MS = 30_000;

// PUBLIC: Runs a shell command inside the container and returns its output
export async function runCommand(
    sandboxId: string,
    command: string
): Promise<{ stdout: string ; stderr: string ; exitCode: Number }> {

    const container = await docker.getContainer(sandboxId);

    const exec = await container.exec({
        Cmd: ["sh" , '-c' , command],
        AttachStdout: true,
        AttachStderr: true
    });

    const stream = await exec.start({ hijack: true, stdin: false });

    let stdout = "";
    let stderr = "";

    await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
            reject(new Error(`Command timed out after ${COMMAND_TIMEOUT_MS / 1000}s`));
        }, COMMAND_TIMEOUT_MS);

        stream.on("data" , (chunk: Buffer) => {
            stdout += chunk.toString("utf8");
        })

        stream.on("end" , () => {
            clearTimeout(timer);
            resolve();
        });

        stream.on("error" , (err: Error) => {
            clearTimeout(timer);
            reject(err);
        });
    });

    const inspect = await exec.inspect();
    return {
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        exitCode: inspect.ExitCode ?? 0,
    };
}


/**
 * PUBLIC: Creates or overwrites a file inside /workspace in the container.
 */
export async function writeFile(
    sandboxId: string,
    filePath: string,
    content: string,
): Promise<string> {

    const encoded = Buffer.from(content , "utf-8").toString("base64");
    const safePath = `/workspace/${filePath}`;

    await runCommand(
    sandboxId,
    `mkdir -p "$(dirname "${safePath}")" && echo "${encoded}" | base64 -d > "${safePath}"`
    );

    return `File created successfully to ${safePath}`;
}

/**
 * PUBLIC: Reads a file's text content from /workspace in the container.
 */
export async function readFile(
    sandboxId: string,
    filePath: string,
): Promise<string>{

    const result = await runCommand(sandboxId , `cat /workspace/${filePath}`);
    return result.stdout;
}