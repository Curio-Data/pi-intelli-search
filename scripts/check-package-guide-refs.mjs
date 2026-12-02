// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd
// Verify generated repository links before staging. Candidate mode substitutes
// the working tree for a prospective tag only; main always means origin/main.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gitReader, worktreeReader } from "./check-dsh-readme-links.mjs";
import { anchorsOf, parseRepoUrl, selectLines } from "./generate-package-readmes.mjs";
import { allLinkTargets } from "./lib/markdown-links.mjs";

const [tag, mode] = process.argv.slice(2);
assert.ok(!mode || mode === "--candidate", "unknown mode");
const [, pkg, version] = /^(pi|mcp|dsh)-v(\d+\.\d+\.\d+(?:-[\w.-]+)?)$/.exec(tag) ?? [];
assert.ok(pkg, "expected a package release tag");
const manifest = {pi: "package.json", mcp: "packages/mcp/package.json", dsh: "plugins/dsh/package.json"}[pkg];
assert.equal(JSON.parse(readFileSync(manifest, "utf8")).version, version);
const source = mode ? worktreeReader() : gitReader(`refs/tags/${tag}`);
const releaseTag = pkg === "dsh" ? `mcp-v${version}` : tag;
const release = mode || tag === releaseTag ? source : gitReader(`refs/tags/${releaseTag}`);
const main = gitReader("origin/main");
const files = {pi: ["pi.README.md"], mcp: ["packages/mcp/README.md"], dsh: ["plugins/dsh/README.md", "plugins/dsh/skills/intelli-search/SKILL.md"]}[pkg];
for (const file of files) {
  const text = source.read(file);
  assert.ok(text, `missing ${file} at ${source.label}`);
  let pinned = 0;
  for (const url of allLinkTargets(text)) {
    const target = parseRepoUrl(url);
    if (!target) continue; // External URLs and same-page anchors are outside this check.
    const reader = target.ref === "main" ? main : release;
    if (reader !== main) { assert.equal(target.ref, releaseTag, url); pinned++; }
    assert.ok(reader.exists(target.path), `missing ${url} at ${reader.label}`);
    if (target.anchor && target.path.endsWith(".md")) {
      const doc = reader.read(target.path);
      const visible = target.path === "README.md" ? selectLines(doc, "root").join("\n") : doc;
      assert.ok(anchorsOf(visible).has(target.anchor), `missing anchor at ${url} (${reader.label})`);
    }
  }
  assert.ok(pinned > 0, `${file} has no release-matched links`);
  console.log(`${file}: ${pinned} pinned links verified against ${release.label}; main targets against ${main.label}`);
}
