import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { cliRun } from "./tools/cli-run.ts";
import { cliReadMore } from "./tools/cli-read-more.ts";
import { cliCommands } from "./tools/cli-commands.ts";
import { config } from "./config.ts";

export function createServer(): McpServer {
  const server = new McpServer({
    name: "sip",
    version: "0.1.0",
  });

  server.tool(
    "cli_run",
    `Execute a CLI command and return the output, optimized for AI context budgets.

Supported tools: ${config.ALLOWED_TOOLS.join(", ")}

For supported tools (gh), JSON mode is automatically injected where possible, stripping large fields (body, diff, patch) to minimize token usage.

If output exceeds the page budget (~8000 chars), it will be truncated. You will receive a result_id in the response. Call cli_read_more(result_id, page=2) to read subsequent pages. Never re-run the command just to get more output — use cli_read_more instead.`,
    {
      tool: z.string().describe("The CLI tool to run (e.g. gh, kubectl, docker)"),
      command: z
        .string()
        .describe('The command and arguments as a string (e.g. "pr list --limit 50 --state open")'),
      json_fields: z
        .string()
        .optional()
        .describe(
          "Comma-separated JSON fields to request (gh only). Overrides the default field set."
        ),
      timeout_ms: z
        .number()
        .optional()
        .describe("Execution timeout in milliseconds. Default: 30000"),
    },
    async ({ tool, command, json_fields, timeout_ms }) => {
      const text = await cliRun({ tool, command, json_fields, timeout_ms });
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "cli_read_more",
    `Read the next page of a previously truncated CLI output.

Use this after cli_run returns a result_id in its [OUTPUT TRUNCATED] trailer. Results are kept for 10 minutes. Never re-run the original command — always use this tool to paginate.`,
    {
      result_id: z.string().describe("The result_id from the [OUTPUT TRUNCATED] trailer"),
      page: z
        .number()
        .optional()
        .describe("Page number to read (1-indexed). Defaults to 2 (the next page after page 1)."),
    },
    ({ result_id, page }) => {
      const text = cliReadMore({ result_id, page });
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "cli_commands",
    `List available subcommands for a CLI tool or subcommand group.

Returns only the COMMANDS section of --help output, not flags. Use this to discover what subcommands are available before running cli_run. Results are cached for the session.`,
    {
      tool: z.string().describe("The CLI tool (e.g. gh, kubectl, docker)"),
      subcommand: z
        .string()
        .optional()
        .describe('Subcommand group to inspect (e.g. "pr", "issue"). Omit for top-level commands.'),
    },
    async ({ tool, subcommand }) => {
      const text = await cliCommands({ tool, subcommand });
      return { content: [{ type: "text", text }] };
    }
  );

  return server;
}
