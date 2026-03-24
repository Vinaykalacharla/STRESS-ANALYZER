import { spawn } from "node:child_process";

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const workspaceRoot = process.cwd();

function runWorkspaceDev(workspace) {
  return spawn(npmCommand, ["run", "dev", "--workspace", workspace], {
    cwd: workspaceRoot,
    shell: process.platform === "win32",
    stdio: "inherit",
  });
}

const processes = [runWorkspaceDev("server"), runWorkspaceDev("client")];
let shuttingDown = false;

function stopAll(exitCode = 0) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  processes.forEach((child) => {
    if (!child.killed) {
      child.kill("SIGINT");
    }
  });

  setTimeout(() => {
    process.exit(exitCode);
  }, 300);
}

process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));

processes.forEach((child) => {
  child.on("exit", (code) => {
    if (!shuttingDown && code && code !== 0) {
      stopAll(code);
    }
  });
});
