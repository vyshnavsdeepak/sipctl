import { describe, it, expect, beforeEach } from "bun:test";
import { storeResult, getPage, clearAll, size } from "../src/buffer/result-buffer.ts";

beforeEach(() => {
  clearAll();
});

describe("result-buffer", () => {
  it("stores and retrieves page 1", () => {
    const content = "hello world";
    const r = storeResult("abc", content, 5);
    expect(r.id).toBe("abc");
    expect(r.totalPages).toBe(3); // "hello" | " worl" | "d"

    const p1 = getPage("abc", 1);
    expect(p1).not.toBeNull();
    expect(p1!.content).toBe("hello");
    expect(p1!.hasMore).toBe(true);
  });

  it("returns page 2 correctly", () => {
    storeResult("abc", "hello world", 5);
    const p2 = getPage("abc", 2);
    expect(p2!.content).toBe(" worl");
    expect(p2!.hasMore).toBe(true);
  });

  it("returns last page with hasMore=false", () => {
    storeResult("abc", "hello world", 5);
    const p3 = getPage("abc", 3);
    expect(p3!.content).toBe("d");
    expect(p3!.hasMore).toBe(false);
  });

  it("returns null for unknown id", () => {
    expect(getPage("notexist", 1)).toBeNull();
  });

  it("tracks size correctly", () => {
    storeResult("a", "data", 100);
    storeResult("b", "data", 100);
    expect(size()).toBe(2);
    clearAll();
    expect(size()).toBe(0);
  });

  it("content fitting in one page has totalPages=1", () => {
    const r = storeResult("x", "short", 100);
    expect(r.totalPages).toBe(1);
    const p1 = getPage("x", 1);
    expect(p1!.hasMore).toBe(false);
  });
});
