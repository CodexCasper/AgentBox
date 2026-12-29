import { createSandbox, destroySandbox } from "./sandbox/setup_sandbox";
import { writeFile, readFile, runCommand } from "./sandbox/exec_commands";

async function main() {
  console.log("1. Creating Docker sandbox...");
  const id = await createSandbox("test-1");
  console.log("   Created sandbox:", id);

  try {
    console.log("2. Writing hello.js...");
    await writeFile(id, "hello.js", 'console.log("Hello from AgentBox!");');

    console.log("3. Reading hello.js back...");
    const content = await readFile(id, "hello.js");
    console.log("   File content:", content);

    console.log("4. Running hello.js inside Docker...");
    const result = await runCommand(id, "node hello.js");
    console.log("   Run output:", result.stdout);
    console.log("   Exit code:", result.exitCode);
  } finally {
    console.log("5. Destroying sandbox...");
    await destroySandbox(id);
    console.log("   Sandbox destroyed!");
  }
}

main();