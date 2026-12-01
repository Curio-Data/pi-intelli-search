# Using the Research Tools

## Tools

The native extension and the MCP server expose the same four operations. Start with `intelli_search` for factual questions, latest versions and release dates; use `intelli_research` for multi-page comparisons, detailed analysis or an evidence gap that search leaves unresolved. The names below are native `Pi` tool names and MCP server tool names; MCP hosts add their own callable-name prefixes. Use the names exposed by the host.

| Tool               | Description                                                                                         |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| `intelli_search`   | Search the web and return a concise answer with a source list numbered to the answer's citation markers where they can be matched (see [Numbered Search Sources](RESEARCH-RESULTS.md#numbered-search-sources)). |
| `intelli_extract`  | Extract query-relevant content from a web page, preserving code and technical detail verbatim.      |
| `intelli_collate`  | Deduplicate and synthesise multiple extractions into a summary. Writes cache.                       |
| `intelli_research` | Search, fetch, extract, collate and cache multi-page research in one call.                        |

Use `query` for a single question. For two or more distinct questions known at launch, pass `queries` instead, with `batchMode: "independent"` for a separate answer per question or `batchMode: "expansion"` for one report on a common topic. Each entry supplies a `query`; its `focusPrompt`, `domains` and `maxUrls` override the corresponding top-level defaults. The page cap applies per entry. An expansion needs at least two completed entries to merge, and the merge request must fit `collationInputBudgetTokens`. If the merge is skipped or fails, the result states why and gives the per-query sections instead. If no entry completes, the result gives each entry's section and outcome; the call returns an error, listing each entry's reason and the batch manifest path when it was written, only when every entry raised an error rather than ending in a degraded outcome such as `no-links`. Ask questions prompted by a finding in a later call. A merged report refers to its members' evidence by cache folder path, and a completed repeat of one of its queries on the same UTC date replaces what those paths hold; see [Same-Day Repeats of Batch Members](RESEARCH-RESULTS.md#same-day-repeats-of-batch-members). The [native batch benchmark](BENCHMARKS.md#batch-research-on-the-native-host) compares five separate calls with one batch and shows how much main-model input went into issuing the next query.

The native `intelli_research` schema declares `minimum: 1` for `maxUrls`. `Pi` 1.2.0 codemode displays this as an `@minimum` constraint. The runtime default page budget and configured upper cap remain controlled by [Settings](PI-CONFIGURATION.md#settings).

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

For `intelli_collate`, keep the original query, URL and title. Copy `extraction` and `sourceType` from the successful extraction result's `details`, set `status` to `success`, and carry `truncated` through when present. For example, if the model returned the text below at its output limit, the collation arguments would be:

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

For a partial batch, read the entry outcomes before relying on coverage. A successful merge lists the member reports, including a saved failure report when available. Source identifiers such as `[S1]` belong to the inventory in the report that cites them; the merged report has its own numbering.

### Deep Research

Always provide a `focusPrompt`. The extraction LLM works best with specific guidance.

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
