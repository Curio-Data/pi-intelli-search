// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd
// Verify the second section in the host result, not in the research cache.
import assert from "node:assert/strict";
import { readFileSync, realpathSync } from "node:fs";
import { basename, dirname } from "node:path";

const [events, tool, temp, heading, member] = process.argv.slice(2);
const ends = readFileSync(events, "utf8").trim().split("\n").map(line => JSON.parse(line))
  .filter(event => event.type === "tool_execution_end" && event.toolName === tool);
assert.equal(ends.length, 1, "expected one MCP batch result");
const [{ result, isError }] = ends;
assert.equal(isError, false);
const textOf = blocks => blocks.filter(block => block.type === "text").map(block => block.text).join("\n");
let text;
if (Array.isArray(result.structuredContent?.content)) {
  // Newer hosts can retain the original MCP result envelope on the event.
  text = textOf(result.structuredContent.content);
} else if (result.details?.fullOutputPath) {
  // Only trust the host detail, never a path printed in provider-controlled text.
  const path = realpathSync(result.details.fullOutputPath);
  assert.equal(dirname(path), realpathSync(temp), "saved output must belong to this invocation");
  assert.match(basename(path), /^pi-mcp-[\da-f]+\.txt$/);
  text = readFileSync(path, "utf8");
} else {
  text = textOf(result.content);
}
const lines = text.split(/\r?\n/);
const title = lines.indexOf(heading);
assert.ok(title >= 0, "missing second query heading in the MCP batch result");
const appendix = lines.indexOf(`**Cache**: \`${member}/\``, title + 1);
assert.ok(appendix > title && lines[appendix + 1] === `**Report**: \`${member}/report.md\``, "second report does not name its cache file");
assert.ok(lines.slice(title + 1, appendix).some(line => line.trim() && line.trim() !== "---"), "missing second report body");
