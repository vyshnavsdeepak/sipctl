import { execute } from "../executor/executor.ts";
import { config } from "../config.ts";

// Cache help output per (tool, subcommand) for the process lifetime
const helpCache = new Map<string, string>();

export interface CliCommandsInput {
  tool: string;
  subcommand?: string;
}

export async function cliCommands(input: CliCommandsInput): Promise<string> {
  const { tool, subcommand } = input;

  if (!config.ALLOWED_TOOLS.includes(tool)) {
    return `[ERROR] Tool "${tool}" is not allowed. Allowed tools: ${config.ALLOWED_TOOLS.join(", ")}`;
  }

  const cacheKey = subcommand ? `${tool}:${subcommand}` : tool;
  if (helpCache.has(cacheKey)) {
    return helpCache.get(cacheKey) ?? "";
  }

  const args = subcommand ? [subcommand, "--help"] : ["--help"];
  const result = await execute(tool, args, 10000);
  const raw = (result.stdout + result.stderr).trim();

  const parsed = extractCommandsSection(raw);
  helpCache.set(cacheKey, parsed);
  return parsed;
}

/**
 * Extract just the COMMANDS/AVAILABLE COMMANDS section from --help output.
 * Falls back to full output if no section found.
 */
function extractCommandsSection(help: string): string {
  const lines = help.split("\n");

  // Find the start of a commands section
  const sectionPattern = /^(COMMANDS|AVAILABLE COMMANDS|SUBCOMMANDS|USAGE)/i;
  let start = -1;
  let end = lines.length;

  for (let i = 0; i < lines.length; i++) {
    if (sectionPattern.test(lines[i]?.trim() ?? "")) {
      if (start === -1) {
        start = i;
      } else {
        // Next top-level section starts — stop here
        end = i;
        break;
      }
    } else if (
      start !== -1 &&
      /^[A-Z]/.test(lines[i]?.trim() ?? "") &&
      (lines[i]?.trim().length ?? 0) > 0
    ) {
      // Another capitalized section heading after we've started
      end = i;
      break;
    }
  }

  if (start === -1) return help; // No section found — return full help

  return lines.slice(start, end).join("\n").trim();
}
