// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd

import { Type } from "typebox";

const extractionSchema = Type.Object({
  url: Type.String(),
  title: Type.String(),
  extraction: Type.String(),
  sourceType: Type.String(),
  status: Type.String(),
  // Optional provenance and diagnostics carried from extraction results.
  // Optional so strict argument sampling that knows only the core keys keeps working.
  inferred: Type.Optional(
    Type.Boolean({
      description:
        "True when this source was guessed from search text rather than cited; collation treats it as a guess and trims it first.",
    }),
  ),
  truncated: Type.Optional(Type.Boolean()),
  error: Type.Optional(Type.String()),
});
const fullPageSchema = Type.Object({
  url: Type.String(),
  title: Type.String(),
  content: Type.String(),
});

export const searchSchema = Type.Object({
  query: Type.String({ description: "Search query" }),
  domains: Type.Optional(
    Type.Array(Type.String(), { description: "Guide search toward these domains; not a fetch allowlist" }),
  ),
});

export const extractSchema = Type.Object({
  url: Type.String({ description: "URL of the page to extract from" }),
  title: Type.String({ description: "Page title" }),
  content: Type.String({ description: "Full page content in markdown" }),
  query: Type.String({ description: "The original search query" }),
  focusPrompt: Type.Optional(
    Type.String({ description: "Optional focus guidance for extraction" }),
  ),
});

export const collateSchema = Type.Object({
  extractions: Type.Array(extractionSchema, {
    description: "Array of per-page extraction results from intelli_extract",
  }),
  query: Type.String({ description: "The original search query" }),
  searchSummary: Type.Optional(
    Type.String({
      description: "Summary from the initial search step; accepted for compatibility, not used as synthesis evidence",
    }),
  ),
  fullPages: Type.Optional(
    Type.Array(fullPageSchema, {
      description: "Full page content for caching (not sent to LLM)",
    }),
  ),
});

const maxUrlsSchema = (description: string) =>
  Type.Number({
    // Rendered by codemode as an @minimum tag since Pi 1.2.0. The MCP
    // runtime already requires a positive integer independently
    // (packages/mcp/src/runtime.ts). No "default": strict-mode schema
    // samplers reject it and the runtime default lives in settings.
    minimum: 1,
    description,
  });

const researchEntrySchema = Type.Object({
  query: Type.String({ description: "What this entry researches" }),
  focusPrompt: Type.Optional(
    Type.String({ description: "Focus guidance for this entry's extractions; overrides the top-level focusPrompt" }),
  ),
  maxUrls: Type.Optional(maxUrlsSchema("Max URLs for this entry; overrides the top-level maxUrls")),
  domains: Type.Optional(
    Type.Array(Type.String(), {
      description: "Guide this entry's search toward these domains; overrides the top-level domains; not a fetch allowlist",
    }),
  ),
});

export const researchSchema = Type.Object({
  query: Type.Optional(
    Type.String({ description: "What to research. Give query or queries, not both" }),
  ),
  queries: Type.Optional(
    Type.Array(researchEntrySchema, {
      minItems: 2,
      description:
        "Batch: two or more distinct queries researched in one call (capped by the maxBatchEntries setting). " +
        "Requires batchMode. Top-level maxUrls, domains and focusPrompt apply to entries that do not set their own",
    }),
  ),
  batchMode: Type.Optional(
    Type.String({
      enum: ["expansion", "independent"],
      description:
        "Required with queries. independent: one section per query. expansion: one merged report with per-query paths, or separate sections if the merge is unavailable",
    }),
  ),
  maxUrls: Type.Optional(maxUrlsSchema("Max URLs to fetch (default: 10, capped by settings.maxUrls)")),
  domains: Type.Optional(
    Type.Array(Type.String(), { description: "Guide search toward these domains; not a fetch allowlist" }),
  ),
  focusPrompt: Type.Optional(Type.String({ description: "Focus guidance for all extractions" })),
});
