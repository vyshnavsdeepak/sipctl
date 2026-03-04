import { describe, it, expect } from "bun:test";
import { condense } from "../src/truncation/json-condenser.ts";

describe("json-condenser", () => {
  it("passes through non-JSON unchanged", () => {
    const plain = "just some text";
    expect(condense(plain, 8000)).toBe(plain);
  });

  it("trims body field to 200 chars", () => {
    const body = "x".repeat(500);
    const input = JSON.stringify({ title: "PR", body });
    const result = condense(input, 8000);
    const parsed = JSON.parse(result);
    expect(parsed.body.endsWith("...[truncated]")).toBe(true);
    expect(parsed.body.length).toBeLessThan(220);
    expect(parsed.title).toBe("PR");
  });

  it("trims diff, patch, content, description fields", () => {
    const long = "y".repeat(500);
    const input = JSON.stringify({ diff: long, patch: long, content: long, description: long });
    const result = condense(input, 8000);
    const parsed = JSON.parse(result);
    for (const field of ["diff", "patch", "content", "description"]) {
      expect(parsed[field].endsWith("...[truncated]")).toBe(true);
    }
  });

  it("does not trim short fields", () => {
    const input = JSON.stringify({ body: "short" });
    const result = condense(input, 8000);
    expect(JSON.parse(result).body).toBe("short");
  });

  it("drops array tail when over 1.5x budget", () => {
    const items = Array.from({ length: 200 }, (_, i) => ({ id: i, title: `Item ${i}` }));
    const input = JSON.stringify(items);
    // Budget of 500 — 1.5x = 750
    const result = condense(input, 500);
    const parsed = JSON.parse(result);
    expect(parsed.length).toBeLessThan(200);
    const last = parsed[parsed.length - 1];
    expect(last._note).toContain("more items omitted");
  });

  it("handles nested objects", () => {
    const input = JSON.stringify({ pr: { body: "x".repeat(500), title: "Test" } });
    const result = condense(input, 8000);
    const parsed = JSON.parse(result);
    expect(parsed.pr.body.endsWith("...[truncated]")).toBe(true);
    expect(parsed.pr.title).toBe("Test");
  });
});
