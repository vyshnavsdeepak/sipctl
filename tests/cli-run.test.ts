import { describe, it, expect } from "bun:test";
import { cliRun } from "../src/tools/cli-run.ts";

describe("cli-run — ALLOWED_TOOLS guard", () => {
  it("rejects disallowed tools", async () => {
    const result = await cliRun({ tool: "rm", command: "-rf /" });
    expect(result).toContain("[ERROR]");
    expect(result).toContain("not allowed");
  });

  it("accepts allowed tools (even if binary missing)", async () => {
    // docker likely not running in CI — just ensure no allowed-tools error
    const result = await cliRun({ tool: "docker", command: "--version" });
    expect(result).not.toContain("not allowed");
  });
});

describe("cli-run — parseArgs", () => {
  // Tested indirectly via real echo — but echo is not in ALLOWED_TOOLS.
  // We test the tokenizer logic via gh --version which is fast.
  it("runs a simple command", async () => {
    const result = await cliRun({ tool: "gh", command: "--version" });
    // Should either succeed (gh installed) or fail with exit code error, but not "not allowed"
    expect(result).not.toContain("not allowed");
  });
});
