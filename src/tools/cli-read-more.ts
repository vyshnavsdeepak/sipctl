import { getPage } from "../buffer/result-buffer.ts";

export interface CliReadMoreInput {
  result_id: string;
  page?: number;
}

export function cliReadMore(input: CliReadMoreInput): string {
  const { result_id, page = 2 } = input;

  const result = getPage(result_id, page);

  if (!result) {
    return `[ERROR] Result not found or expired. result_id="${result_id}" may have timed out (TTL: 10 minutes).`;
  }

  const footer = result.hasMore
    ? `\n\n[Page ${result.page} of ${result.totalPages}] To continue: call cli_read_more with result_id="${result_id}" and page=${result.page + 1}`
    : `\n\n[Page ${result.page} of ${result.totalPages}] End of output.`;

  return result.content + footer;
}
