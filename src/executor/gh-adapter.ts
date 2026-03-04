import { execute } from "./executor.ts";
import type { Adapter, AdapterResult } from "./adapters.ts";

// Minimal default fields per subcommand — excludes body/diff/patch to save tokens
const DEFAULT_JSON_FIELDS: Record<string, string> = {
  "pr list": "number,title,state,url,updatedAt,headRefName,isDraft,author",
  "pr view":
    "number,title,state,url,updatedAt,headRefName,isDraft,author,labels,milestone,assignees",
  "pr status": "currentBranch,createdBy,needsReview",
  "issue list": "number,title,state,url,updatedAt,labels,assignees,author",
  "issue view": "number,title,state,url,updatedAt,labels,assignees,author,comments",
  "issue status": "assigned,mentioned,reviewed",
  "run list": "databaseId,name,status,conclusion,workflowName,headBranch,createdAt,updatedAt,url",
  "run view":
    "databaseId,name,status,conclusion,workflowName,headBranch,createdAt,updatedAt,url,jobs",
  "release list": "tagName,name,isDraft,isPrerelease,publishedAt,url",
  "release view": "tagName,name,isDraft,isPrerelease,publishedAt,url,assets",
  "repo list": "name,description,isPrivate,stargazerCount,updatedAt,url",
  "repo view": "name,description,isPrivate,stargazerCount,updatedAt,url,defaultBranchRef",
};

// Cache for runtime JSON support detection (per subcommand key)
const jsonSupportCache = new Map<string, boolean>();

function subcommandKey(args: string[]): string {
  // First two non-flag tokens
  const tokens = args.filter((a) => !a.startsWith("-")).slice(0, 2);
  return tokens.join(" ");
}

function hasUserJsonFlags(args: string[]): boolean {
  return args.some((a) => a === "--json" || a === "--jq" || a === "--template");
}

async function supportsJson(subKey: string, args: string[]): Promise<boolean> {
  if (jsonSupportCache.has(subKey)) return jsonSupportCache.get(subKey) ?? false;

  // Run --help and check for "--json fields" string
  const helpArgs = [...args.slice(0, 2), "--help"];
  const result = await execute("gh", helpArgs, 5000);
  const supported = (result.stdout + result.stderr).includes("--json");
  jsonSupportCache.set(subKey, supported);
  return supported;
}

export const ghAdapter: Adapter = {
  async run(bin: string, args: string[], jsonFields?: string): Promise<AdapterResult> {
    // Don't inject if user already specified JSON flags
    if (hasUserJsonFlags(args)) {
      const result = await execute(bin, args);
      const output = result.stdout || result.stderr;
      return { output, isJson: looksLikeJson(output), exitCode: result.exitCode };
    }

    const key = subcommandKey(args);
    const defaultFields = DEFAULT_JSON_FIELDS[key];
    const fields = jsonFields ?? defaultFields;

    if (fields) {
      // Known subcommand — inject JSON mode
      const enrichedArgs = [...args, "--json", fields];
      const result = await execute(bin, enrichedArgs);
      if (result.exitCode === 0) {
        return { output: result.stdout, isJson: true, exitCode: 0 };
      }
      // Fall through to plain mode if JSON injection failed
    } else {
      // Unknown subcommand — probe for JSON support
      const supported = await supportsJson(key, args);
      if (supported) {
        // Let gh decide fields; just inject --json without field list to get all
        // but that can be huge — skip injection for unknown subcommands, plain mode
      }
    }

    // Plain mode fallback
    const result = await execute(bin, args);
    const output = result.stdout || result.stderr;
    return { output, isJson: looksLikeJson(output), exitCode: result.exitCode };
  },
};

function looksLikeJson(s: string): boolean {
  const t = s.trimStart();
  return t.startsWith("{") || t.startsWith("[");
}

// Exported for testing
export { subcommandKey, hasUserJsonFlags, DEFAULT_JSON_FIELDS };
