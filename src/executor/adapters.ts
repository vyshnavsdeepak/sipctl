import { ghAdapter } from "./gh-adapter.ts";
import { genericAdapter } from "./generic-adapter.ts";

export interface AdapterResult {
  output: string;
  isJson: boolean;
  exitCode: number;
}

export interface Adapter {
  run(bin: string, args: string[], jsonFields?: string): Promise<AdapterResult>;
}

const registry: Record<string, Adapter> = {
  gh: ghAdapter,
  kubectl: genericAdapter,
  docker: genericAdapter,
};

export function getAdapter(tool: string): Adapter {
  return registry[tool] ?? genericAdapter;
}
