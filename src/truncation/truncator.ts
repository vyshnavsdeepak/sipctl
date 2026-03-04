import { randomUUID } from "node:crypto";
import { config } from "../config.ts";
import { storeResult } from "../buffer/result-buffer.ts";
import { condense } from "./json-condenser.ts";

export interface TruncationResult {
  text: string;
  truncated: boolean;
  resultId?: string;
  totalPages?: number;
}

export function truncate(rawOutput: string, isJson: boolean): TruncationResult {
  const pageSize = config.PAGE_SIZE_CHARS;

  // Condense JSON before measuring
  const output = isJson ? condense(rawOutput, pageSize) : rawOutput;

  if (output.length <= pageSize) {
    return { text: output, truncated: false };
  }

  // Store the full (condensed) output in the buffer
  const id = randomUUID();
  const buffered = storeResult(id, output, pageSize);

  const page1 = output.slice(0, pageSize);
  const remaining = output.length - pageSize;

  const trailer = [
    "",
    "[OUTPUT TRUNCATED]",
    `Showing page 1 of ${buffered.totalPages} (~${pageSize} chars, ${remaining} remaining)`,
    `To read more: call cli_read_more with result_id="${id}" and page=2`,
  ].join("\n");

  return {
    text: page1 + trailer,
    truncated: true,
    resultId: id,
    totalPages: buffered.totalPages,
  };
}
