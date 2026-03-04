import { describe, it, expect } from "bun:test";
import {
  subcommandKey,
  hasUserJsonFlags,
  DEFAULT_JSON_FIELDS,
} from "../src/executor/gh-adapter.ts";

describe("gh-adapter — subcommandKey", () => {
  it("extracts first two non-flag tokens", () => {
    expect(subcommandKey(["pr", "list", "--state", "open"])).toBe("pr list");
    expect(subcommandKey(["issue", "view", "42"])).toBe("issue view");
    expect(subcommandKey(["repo", "list"])).toBe("repo list");
  });

  it("skips leading flags", () => {
    expect(subcommandKey(["--debug", "pr", "list"])).toBe("pr list");
  });

  it("returns partial key for single-word commands", () => {
    expect(subcommandKey(["status"])).toBe("status");
  });
});

describe("gh-adapter — hasUserJsonFlags", () => {
  it("detects --json flag", () => {
    expect(hasUserJsonFlags(["pr", "list", "--json", "number,title"])).toBe(true);
  });

  it("detects --jq flag", () => {
    expect(hasUserJsonFlags(["pr", "list", "--jq", ".[] | .number"])).toBe(true);
  });

  it("detects --template flag", () => {
    expect(hasUserJsonFlags(["pr", "view", "--template", "{{.title}}"])).toBe(true);
  });

  it("returns false when no JSON flags", () => {
    expect(hasUserJsonFlags(["pr", "list", "--state", "open"])).toBe(false);
  });
});

describe("gh-adapter — DEFAULT_JSON_FIELDS", () => {
  it("has entries for common subcommands", () => {
    expect(DEFAULT_JSON_FIELDS["pr list"]).toBeTruthy();
    expect(DEFAULT_JSON_FIELDS["issue list"]).toBeTruthy();
    expect(DEFAULT_JSON_FIELDS["run list"]).toBeTruthy();
  });

  it("excludes body/diff/patch from pr list fields", () => {
    const fields = DEFAULT_JSON_FIELDS["pr list"] ?? "";
    expect(fields).not.toContain("body");
    expect(fields).not.toContain("diff");
    expect(fields).not.toContain("patch");
  });

  it("excludes body from issue list fields", () => {
    const fields = DEFAULT_JSON_FIELDS["issue list"] ?? "";
    expect(fields).not.toContain("body");
  });
});
