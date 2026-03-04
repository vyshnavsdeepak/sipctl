#!/usr/bin/env node
"use strict";

const { spawnSync } = require("child_process");
const { existsSync } = require("fs");
const path = require("path");
const os = require("os");

const BUN_CANDIDATES = [
  // PATH lookup handled via spawnSync with env
  "bun",
  path.join(os.homedir(), ".bun", "bin", "bun"),
  "/opt/homebrew/bin/bun",
  "/usr/local/bin/bun",
];

function findBun() {
  for (const candidate of BUN_CANDIDATES) {
    if (candidate === "bun") {
      // Check if bun is on PATH
      const result = spawnSync("which", ["bun"], { encoding: "utf8" });
      if (result.status === 0 && result.stdout.trim()) return "bun";
    } else if (existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

const bun = findBun();
if (!bun) {
  console.error(
    [
      "error: bun is required to run sip but was not found.",
      "",
      "Install bun:",
      "  brew install bun          # macOS / Linux via Homebrew",
      "  curl -fsSL https://bun.sh/install | bash  # or official installer",
      "",
      "Alternatively, install the pre-compiled binary via Homebrew:",
      "  brew tap vyshnavsdeepak/sipctl && brew install sipctl",
    ].join("\n")
  );
  process.exit(1);
}

const entry = path.join(__dirname, "..", "src", "index.ts");
const result = spawnSync(bun, [entry, ...process.argv.slice(2)], {
  stdio: "inherit",
});

process.exit(result.status ?? 1);
