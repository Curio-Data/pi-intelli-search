# Using the Research Tools

## Tools

The native extension and the Model Context Protocol (MCP) server expose the same four operations. Start with `intelli_search` for factual questions, latest versions and release dates; use `intelli_research` for multi-page comparisons, detailed analysis or an evidence gap that search leaves unresolved. The names below are native `Pi` tool names and MCP server tool names; MCP hosts add their own callable-name prefixes. Use the names exposed by the host.

| Tool               | Description                                                                                         |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| `intelli_search`   | Search the web and return a concise answer with a source list numbered to the answer's citation markers where they can be matched (see [Numbered Search Sources](RESEARCH-RESULTS.md#numbered-search-sources)). |
| `intelli_extract`  | Extract relevant passages from supplied page text. The model is asked to retain exact code, signatures and version details.      |
| `intelli_collate`  | Deduplicate and synthesise multiple extractions into a summary. Writes cache.                       |
| `intelli_research` | Search, fetch, extract, collate and cache multi-page research in one call.                        |

For research on one question, pass `query`. For two or more distinct questions already known (up to `maxBatchEntries`), pass `queries` with `batchMode: "independent"` for separate answers or `"expansion"` for a combined report. Ask a follow-up that depends on a finding in a later call.

Each batch entry supplies a `query` and can override the top-level `focusPrompt`, `domains` and `maxUrls`. The page budget applies to each question. Set `maxUrls` to at least 1; the host configuration sets the default and upper limit. See [native settings](PI-CONFIGURATION.md#settings) or [MCP tuning](MCP.md#tuning).

<a id="quick-start"></a>
## Usage Examples

These examples describe tool calls for the agent, not shell commands. MCP hosts add their own tool-name prefixes.

### Quick Search

```text
intelli_search(query="TypeScript 5.8 release date")
```

### Manual Extraction and Collation

Use manual extraction when the pages are already available or each page needs different extraction instructions. If only the addresses are known, retrieve the pages first. Pass the text to `intelli_extract`; the URL identifies the source but does not request a fetch. This example uses an invented reference page.

```json
{
  "query": "What is the retry delay?",
  "url": "https://example.org/client",
  "title": "Client reference",
  "content": "Retry after 30 seconds.",
  "focusPrompt": "Keep the delay and its unit."
}
```

For `intelli_collate`, keep the original query, URL and title. For a successful, nonempty extraction, set `status` to `success`. If the host exposes the extraction result's `details`, copy `extraction` and `sourceType`, and carry `truncated` through when present. If only text is visible, copy the body under `### Extraction:` without its trailing output-limit warning. Use the first line to identify `sourceType` as described in the [native skill](../skills/intelli-search/SKILL.md#complex-multi-angle-research-use-manual-orchestration); set `truncated: true` if the warning is present. For an address inferred from search text, also pass `inferred: true`. For example, if the model returned the text below at its output limit, the collation arguments would be:

```json
{
  "query": "What is the retry delay?",
  "extractions": [
    {
      "url": "https://example.org/client",
      "title": "Client reference",
      "extraction": "API reference: retry after 30 seconds.",
      "sourceType": "API reference",
      "status": "success",
      "truncated": true
    }
  ]
}
```

The report identifies the extraction as caller-supplied and marks it as possibly truncated. To keep a full-page file beside it, also pass the original `url`, `title` and `content` in `fullPages`. `fullPages` supplies files for inspection, not additional synthesis evidence. If one of several extractions fails, include its URL and title with `status: "failed"`, an empty `extraction`, a `sourceType` such as `unknown` and, if available, its `error`. Failed items describe coverage; at least one successful extraction is needed for synthesis.

### Planned Research Questions

For a request such as “Explain how a long-running reader affects a database checkpoint”, use one query if it covers both parts. When separate searches are needed to inform the same decision, pass expansion arguments to `intelli_research`:

```json
{
  "batchMode": "expansion",
  "domains": ["sqlite.org"],
  "maxUrls": 3,
  "queries": [
    {
      "query": "SQLite WAL reader snapshots",
      "focusPrompt": "Identify when a snapshot ends."
    },
    {
      "query": "SQLite WAL checkpoint progress",
      "focusPrompt": "Explain how readers limit progress."
    }
  ]
}
```

For a request such as “Prepare separate notes on backup consistency and path handling”, use independent mode to keep the answers separate:

```json
{
  "batchMode": "independent",
  "maxUrls": 2,
  "queries": [
    {
      "query": "SQLite online backup API",
      "focusPrompt": "Identify when a backup is consistent."
    },
    {
      "query": "Python pathlib pure paths",
      "focusPrompt": "List operations that require no I/O."
    }
  ]
}
```

Check the completion count at the top of the batch result. The merge covers only completed entries; a merged answer can therefore leave some questions unanswered. An expansion needs at least two completed entries and a merge request that fits `collationInputBudgetTokens`. If the merge is skipped or fails, the result explains why and gives the per-query sections instead. If every entry raised an error, the call instead lists the individual errors and the manifest path if saved. A degraded result such as `no-links` is not an execution error.

In **Per-Query Reports**, distinguish a new member report from an earlier report kept after a failed repeat. The latter is not evidence from this attempt. To retain a merge, check for a saved batch report path as well as a synthesis in the tool result. Source identifiers such as `[S1]` belong to the report that cites them. See [Evidence and Provenance](RESEARCH-RESULTS.md#evidence-and-provenance) for what the merge model sees and how its references are checked. Before repeating a member query on the same day, [retain its evidence](RESEARCH-RESULTS.md#same-day-repeats-of-batch-members). For a measured comparison of a batch with five separate calls, see the [native benchmark](BENCHMARKS.md#batch-research-on-the-native-host).

### Deep Research

Use `query` to say what to find and `focusPrompt` to say which details to keep from each page. In this example the research needs syntax and migration examples, not just a list of rune names.

```text
intelli_research(
  query="Svelte 5 runes tutorial examples",
  focusPrompt="Extract the core rune concepts ($state, $derived, $effect), their syntax, and how they replace the old reactive declarations. Include migration patterns from Svelte 4."
)
```

Check the result before opening the cache. If this run saved a report, use its inventory or **Failed Sources** list to locate the relevant passages. A search answer returned after every fetch failed is a lead, not evidence from those pages. See [Extraction Diagnostics](RESEARCH-RESULTS.md#extraction-diagnostics) before repeating a billed call.

### Targeted Research With Domain Guidance

```text
intelli_research(
  query="Cloudflare Workers KV write timeout limits",
  focusPrompt="Extract KV write limits, timeout thresholds, storage limits, and any workarounds for bulk writes. Focus on hard numbers and error messages.",
  maxUrls=3,
  domains=["developers.cloudflare.com"]
)
```

`domains` tells search where to look. It adds a `site:` expression to the query. When the OpenRouter web search tool is enabled, its engine filter also receives the union of the request domains and `searchWebSearch.allowedDomains`. The fetcher does not enforce that list: a report can include pages from other hosts. Engine support for allow and exclude lists differs; see [native searchWebSearch keys](PI-CONFIGURATION.md#searchwebsearch-keys) or [MCP tuning](MCP.md#tuning).

### Comparing Options

```text
intelli_research(
  query="Tailwind CSS vs Vanilla Extract comparison 2026",
  focusPrompt="Extract pros/cons, bundle size benchmarks, DX tradeoffs, and migration costs. Note which claims come from official sources vs blog opinions."
)
```
