import { execute } from "./executor.ts";
import type { Adapter, AdapterResult } from "./adapters.ts";

export const genericAdapter: Adapter = {
  async run(bin: string, args: string[], _jsonFields?: string): Promise<AdapterResult> {
    const result = await execute(bin, args);
    const output = result.stdout || result.stderr;
    return {
      output,
      isJson: false,
      exitCode: result.exitCode,
    };
  },
};
