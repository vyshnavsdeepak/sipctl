export const config = {
  PAGE_SIZE_CHARS: Number.parseInt(process.env.CLI_ROUTER_PAGE_SIZE ?? "8000"),
  BUFFER_TTL_MS: Number.parseInt(process.env.CLI_ROUTER_BUFFER_TTL ?? "600000"),
  EXEC_TIMEOUT_MS: Number.parseInt(process.env.CLI_ROUTER_TIMEOUT ?? "30000"),
  MAX_BUFFER_ENTRIES: 100,
  ALLOWED_TOOLS: (process.env.CLI_ROUTER_TOOLS ?? "gh,kubectl,docker").split(","),
} as const;
