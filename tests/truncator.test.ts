import { describe, it, expect, beforeEach } from "bun:test";
import { clearAll } from "../src/buffer/result-buffer.ts";
import { truncate } from "../src/truncation/truncator.ts";
import { config } from "../src/config.ts";

const PAGE = config.PAGE_SIZE_CHARS;

beforeEach(() => {
  clearAll();
});

describe("truncator", () => {
  it("returns output directly when under budget", () => {
    const short = "x".repeat(PAGE - 1);
    const result = truncate(short, false);
    expect(result.truncated).toBe(false);
    expect(result.text).toBe(short);
    expect(result.resultId).toBeUndefined();
  });

  it("exactly at budget — not truncated", () => {
    const exact = "x".repeat(PAGE);
    const result = truncate(exact, false);
    expect(result.truncated).toBe(false);
  });

  it("one char over budget — truncated", () => {
    const over = "x".repeat(PAGE + 1);
    const result = truncate(over, false);
    expect(result.truncated).toBe(true);
    expect(result.resultId).toBeTypeOf("string");
    expect(result.resultId!.length).toBeGreaterThan(10);
    expect(result.totalPages).toBe(2);
  });

  it("truncated result contains trailer with result_id", () => {
    const over = "a".repeat(PAGE * 3);
    const result = truncate(over, false);
    expect(result.text).toContain("[OUTPUT TRUNCATED]");
    expect(result.text).toContain(result.resultId!);
    expect(result.text).toContain("page=2");
  });

  it("page 1 content is exactly PAGE_SIZE chars", () => {
    const over = "z".repeat(PAGE * 3);
    const result = truncate(over, false);
    // page 1 content = first PAGE chars + trailer
    expect(result.text.startsWith("z".repeat(PAGE))).toBe(true);
  });
});
