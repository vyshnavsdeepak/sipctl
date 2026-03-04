import { describe, it, expect, beforeEach } from "bun:test";
import { clearAll, storeResult } from "../src/buffer/result-buffer.ts";
import { cliReadMore } from "../src/tools/cli-read-more.ts";

beforeEach(() => {
  clearAll();
});

describe("cli-read-more", () => {
  it("returns error for unknown result_id", () => {
    const result = cliReadMore({ result_id: "nonexistent" });
    expect(result).toContain("[ERROR]");
    expect(result).toContain("nonexistent");
  });

  it("returns page 2 content", () => {
    storeResult("test-id", "page1contentpage2content", 12);
    const result = cliReadMore({ result_id: "test-id", page: 2 });
    expect(result).toContain("page2content");
    expect(result).toContain("Page 2 of 2");
    expect(result).toContain("End of output");
  });

  it("includes next-page hint when more pages remain", () => {
    storeResult("test-id", "aaaaabbbbbccccc", 5);
    const result = cliReadMore({ result_id: "test-id", page: 1 });
    expect(result).toContain("page=2");
  });

  it("defaults page to 2 when not specified", () => {
    storeResult("test-id", "page1contentpage2content", 12);
    const result = cliReadMore({ result_id: "test-id" });
    expect(result).toContain("page2content");
  });
});
