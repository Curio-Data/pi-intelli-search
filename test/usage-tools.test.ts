// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import type { Api, AssistantMessage, Context, Model, SimpleStreamOptions } from "@earendil-works/pi-ai";
import type { NativeUsageRecord } from "../src/native-usage.js";
import type { FetchedPage } from "../src/types.js";
import { invalidateSettingsCache } from "../src/settings.js";
import * as prompts from "../src/prompts.js";
import { intelliSearchTool } from "../src/tools/intelli-search.js";
import { intelliExtractTool } from "../src/tools/intelli-extract.js";
import { intelliCollateTool } from "../src/tools/intelli-collate.js";
import { intelliResearchTool, __harness } from "../src/tools/intelli-research.js";

type RegisteredTool =
  | typeof intelliSearchTool
  | typeof intelliExtractTool
  | typeof intelliCollateTool
  | typeof intelliResearchTool;

const INPUT_BY_MODEL: Record<string, number> = {
  "fixture-search": 11,
  "fixture-extract": 22,
  "fixture-collate": 33,
};

function completion(model: Model<Api>, context: Context, _options?: SimpleStreamOptions): AssistantMessage {
  const prompt = Object.entries(prompts).find(([, text]) => text === context.systemPrompt)?.[0];
  assert.ok(prompt, `unexpected system prompt: ${context.systemPrompt}`);
  let text: string;
  if (prompt === "SEARCH_SYSTEM_PROMPT") text = "Fixture answer [A](https://example.com/a)";
  else if (prompt === "EXTRACTION_SYSTEM_PROMPT") text = "Fixture extraction [A](https://example.com/a)";
  else if (prompt === "COLLATION_SYSTEM_PROMPT") text = "Fixture synthesis [S1]";
  else text = "[]";
  const input = INPUT_BY_MODEL[model.id] ?? 44;
  return {
    role: "assistant",
    api: "openai-completions",
    provider: "openrouter",
    model: model.id,
    content: [{ type: "text", text }],
    stopReason: "stop",
    timestamp: 0,
    usage: {
      input,
      output: 5,
      cacheRead: 0,
      cacheWrite: 0,
      totalTokens: input + 5,
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
    },
  };
}

describe("native tool usage recording", () => {
  it("threads one registration's recorder through all four real tool execute paths", async () => {
    const root = await mkdtemp(join(tmpdir(), "pi-intelli-usage-tools-"));
    const agent = join(root, "agent");
    await mkdir(agent, { recursive: true });
    const previousAgent = process.env.PI_CODING_AGENT_DIR;
    const previousFetchPages = __harness.fetchPages;
    process.env.PI_CODING_AGENT_DIR = agent;
    const records: NativeUsageRecord[] = [];
    let searchTool: typeof intelliSearchTool | undefined;
    let extractTool: typeof intelliExtractTool | undefined;
    let collateTool: typeof intelliCollateTool | undefined;
    let researchTool: typeof intelliResearchTool | undefined;

    try {
      await writeFile(join(agent, "settings.json"), JSON.stringify({
        "pi-intelli-search": {
          searchModel: { provider: "openrouter", model: "fixture-search" },
          extractModel: { provider: "openrouter", model: "fixture-extract" },
          collateModel: { provider: "openrouter", model: "fixture-collate" },
          defaultUrls: 1,
          maxUrls: 1,
          extractionConcurrency: 1,
          disableLlmsFullDiscovery: true,
          disableTelemetry: true,
        },
      }));
      const { default: register } = await import("../src/index.js");
      register({
        registerTool(tool: RegisteredTool) {
          if (tool.name === "intelli_search") searchTool = tool as typeof intelliSearchTool;
          else if (tool.name === "intelli_extract") extractTool = tool as typeof intelliExtractTool;
          else if (tool.name === "intelli_collate") collateTool = tool as typeof intelliCollateTool;
          else if (tool.name === "intelli_research") researchTool = tool as typeof intelliResearchTool;
        },
        on() {},
        appendUsage(record: NativeUsageRecord) { records.push(record); },
      } as unknown as ExtensionAPI);

      const ctx = {
        cwd: root,
        hasUI: false,
        isProjectTrusted: () => false,
        ui: { setWorkingIndicator: () => {} },
        modelRegistry: {
          find: (provider: string, id: string) => ({ provider, id, maxTokens: 8192 }),
          getApiKeyAndHeaders: async () => ({ ok: true, apiKey: "fixture" }),
          streamSimple: (model: Model<Api>, context: Context, options?: SimpleStreamOptions) => ({
            result: async () => completion(model, context, options),
          }),
        },
      } as unknown as ExtensionContext;
      const page: FetchedPage = {
        url: "https://example.com/a",
        title: "Page A",
        content: "Full fixture page",
        status: "success",
        source: "defuddle",
      };
      __harness.fetchPages = async () => [page];

      await searchTool!.execute("search", { query: "fixture" }, undefined, undefined, ctx);
      await extractTool!.execute("extract", {
        url: page.url,
        title: page.title,
        content: page.content,
        query: "fixture",
        focusPrompt: "Preserve fixture details",
      }, undefined, undefined, ctx);
      await collateTool!.execute("collate", {
        query: "fixture",
        extractions: [{
          url: page.url,
          title: page.title,
          extraction: "Fixture extraction [A](https://example.com/a)",
          sourceType: "official docs",
          status: "success",
        }],
      }, undefined, undefined, ctx);
      await researchTool!.execute("research", {
        query: "fixture",
        maxUrls: 1,
        focusPrompt: "Preserve fixture details",
      }, undefined, () => {}, ctx);

      assert.deepEqual(records.map((record) => record.model), [
        "fixture-search",
        "fixture-extract",
        "fixture-collate",
        "fixture-search",
        "fixture-extract",
        "fixture-collate",
      ]);
      assert.deepEqual(records.map((record) => record.usage.input), [11, 22, 33, 11, 22, 33]);
      for (const record of records) assert.equal(record.kind, "pi-intelli-search");
    } finally {
      __harness.fetchPages = previousFetchPages;
      if (previousAgent === undefined) delete process.env.PI_CODING_AGENT_DIR;
      else process.env.PI_CODING_AGENT_DIR = previousAgent;
      invalidateSettingsCache();
    }
  });
});
