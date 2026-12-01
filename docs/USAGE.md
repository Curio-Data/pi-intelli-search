# Using the Research Tools

## Tools

The native extension and the Model Context Protocol (MCP) server expose the same four operations. Start with `intelli_search` for factual questions, latest versions and release dates; use `intelli_research` for multi-page comparisons, detailed analysis or an evidence gap that search leaves unresolved. The names below are native `Pi` tool names and MCP server tool names; MCP hosts add their own callable-name prefixes. Use the names exposed by the host.

| Tool               | Description                                                                                         |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| `intelli_search`   | Search the web and return a concise answer with a source list numbered to the answer's citation markers where they can be matched (see [Numbered Search Sources](RESEARCH-RESULTS.md#numbered-search-sources)). |
| `intelli_extract`  | Extract relevant passages from supplied page text. The model is asked to retain exact code, signatures and version details.      |
| `intelli_collate`  | Deduplicate and synthesise multiple extractions into a summary. Writes cache.                       |
| `intelli_research` | Search, fetch, extract, collate and cache multi-page research in one call.                        |

For research on one question, pass `query`. For distinct questions already known, pass `queries` with `batchMode: "independent"` for separate answers or `"expansion"` for a combined report. Ask a follow-up that depends on a finding in a later call.

Each batch entry supplies a `query` and can override the top-level `focusPrompt`, `domains` and `maxUrls`. The page budget applies to each question. Set `maxUrls` to at least 1; the host configuration sets the default and upper limit. See [native settings](PI-CONFIGURATION.md#settings) or [MCP tuning](MCP.md#tuning).

<a id="quick-start"></a>
## Usage Examples

These examples describe tool calls for the agent, not shell commands. MCP hosts add their own tool-name prefixes.

### Quick Search

```text
intelli_search(query="TypeScript 5.8 release date")
```

### Manual Extraction and Collation

When the page text is already available, supply it directly to `intelli_extract`. These arguments use an invented reference page; the URL identifies the source, not a page the tool will fetch.

```json
{
  "query": "What is the retry delay?",
  "url": "https://example.org/client",
  "title": "Client reference",
  "content": "Retry after 30 seconds.",
  "focusPrompt": "Keep the delay and its unit."
}
```

For `intelli_collate`, keep the original query, URL and title. Set `status` to `success`. If the host exposes the extraction result's `details`, copy `extraction` and `sourceType`, and carry `truncated` through when present. If only text is visible, copy the body under `### Extraction:` without its trailing output-limit warning. Use the first line to identify `sourceType` as described in the [native skill](../skills/intelli-search/SKILL.md#complex-multi-angle-research-use-manual-orchestration); set `truncated: true` if the warning is present. For an address inferred from search text, also pass `inferred: true`. For example, if the model returned the text below at its output limit, the collation arguments would be:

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

The report identifies the extraction as caller-supplied and marks it as possibly truncated. To keep a full-page file beside it, also pass the original `url`, `title` and `content` in `fullPages`. Neither operation establishes that research fetched the page.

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

Read the entry outcomes before relying on coverage. An expansion needs two completed entries and a merge request that fits `collationInputBudgetTokens`. If the merge is skipped or fails, the result explains why and gives the per-query sections instead. If every entry raised an error, the call instead lists the individual errors and the manifest path if saved. A degraded result such as `no-links` is not an execution error.

A successful merge lists the member reports, including a saved failure report when available. Source identifiers such as `[S1]` belong to the report that cites them. See [Evidence and Provenance](RESEARCH-RESULTS.md#evidence-and-provenance) for what the merge model sees and how its references are checked. Before repeating a member query on the same day, [retain its evidence](RESEARCH-RESULTS.md#same-day-repeats-of-batch-members). For a measured comparison of a batch with five separate calls, see the [native benchmark](BENCHMARKS.md#batch-research-on-the-native-host).

### Deep Research

Use `query` to say what to find and `focusPrompt` to say which details to keep from each page. In this example the research needs syntax and migration examples, not just a list of rune names.

```text
intelli_research(
  query="Svelte 5 runes tutorial examples",
  focusPrompt="Extract the core rune concepts ($state, $derived, $effect), their syntax, and how they replace the old reactive declarations. Include migration patterns from Svelte 4."
)
```

### Targeted Research With Domain Guidance

```text
intelli_research(
  query="Cloudflare Workers KV write timeout limits",
  focusPrompt="Extract KV write limits, timeout thresholds, storage limits, and any workarounds for bulk writes. Focus on hard numbers and error messages.",
  maxUrls=3,
  domains=["developers.cloudflare.com"]
)
```

`domains` guides source selection, it is not a security boundary: the query gains a `site:` expression, and with the web search tool enabled the same domains are also combined with `searchWebSearch.allowedDomains` and sent as an engine filter. The lists are combined, not intersected, and returned uniform resource locators (URLs) are not checked against a local hostname allowlist before fetching. Engine support for allow and exclude lists differs; see [native searchWebSearch keys](PI-CONFIGURATION.md#searchwebsearch-keys) or [MCP tuning](MCP.md#tuning).

### Comparing Options

```text
intelli_research(
  query="Tailwind CSS vs Vanilla Extract comparison 2026",
  focusPrompt="Extract pros/cons, bundle size benchmarks, DX tradeoffs, and migration costs. Note which claims come from official sources vs blog opinions."
)
```
