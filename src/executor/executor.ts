import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { config } from "../config.ts";

const execFileAsync = promisify(execFile);

export interface ExecResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export async function execute(
  bin: string,
  args: string[],
  timeoutMs: number = config.EXEC_TIMEOUT_MS
): Promise<ExecResult> {
  const env = {
    ...process.env,
    NO_COLOR: "1",
    TERM: "dumb",
  };

  try {
    const { stdout, stderr } = await execFileAsync(bin, args, {
      timeout: timeoutMs,
      maxBuffer: 10 * 1024 * 1024, // 10 MB
      env,
    });
    return { stdout, stderr, exitCode: 0 };
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; code?: number | string; killed?: boolean };
    if (e.killed) {
      return {
        stdout: e.stdout ?? "",
        stderr: `[TIMEOUT] Command timed out after ${timeoutMs}ms`,
        exitCode: 124,
      };
    }
    return {
      stdout: e.stdout ?? "",
      stderr: e.stderr ?? String(err),
      exitCode: typeof e.code === "number" ? e.code : 1,
    };
  }
}
