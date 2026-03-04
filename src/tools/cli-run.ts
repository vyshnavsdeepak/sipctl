import { config } from "../config.ts";
import { getAdapter } from "../executor/adapters.ts";
import { truncate } from "../truncation/truncator.ts";

export interface CliRunInput {
  tool: string;
  command: string;
  json_fields?: string;
  timeout_ms?: number;
}

export async function cliRun(input: CliRunInput): Promise<string> {
  const { tool, command, json_fields, timeout_ms } = input;

  if (!config.ALLOWED_TOOLS.includes(tool)) {
    return `[ERROR] Tool "${tool}" is not allowed. Allowed tools: ${config.ALLOWED_TOOLS.join(", ")}`;
  }

  // Parse command string into args array
  const args = parseArgs(command);

  const adapter = getAdapter(tool);

  let adapterResult: Awaited<ReturnType<typeof adapter.run>>;
  try {
    adapterResult = await adapter.run(tool, args, json_fields);
  } catch (err) {
    return `[ERROR] Execution failed: ${err instanceof Error ? err.message : String(err)}`;
  }

  if (adapterResult.exitCode !== 0 && !adapterResult.output.trim()) {
    return `[ERROR] Command exited with code ${adapterResult.exitCode}`;
  }

  const output = adapterResult.output.trim();
  if (!output) {
    return "(no output)";
  }

  const result = truncate(output, adapterResult.isJson);
  return result.text;
}

/**
 * Simple shell-like tokenizer: respects single and double quotes.
 */
function parseArgs(command: string): string[] {
  const args: string[] = [];
  let current = "";
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < command.length; i++) {
    const ch = command[i] ?? "";
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
    } else if (ch === " " && !inSingle && !inDouble) {
      if (current) {
        args.push(current);
        current = "";
      }
    } else {
      current += ch;
    }
  }
  if (current) args.push(current);
  return args;
}
