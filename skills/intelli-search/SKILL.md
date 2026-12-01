---
name: intelli-search
description: "Research the web for current information. Use for docs, APIs, best practices, library updates, or questions requiring up-to-date web sources. Supports single questions, planned research batches and a persistent .search/ cache for follow-up."
---

# Intelli Search

## When to Use Which Tool

Use one query if it covers the task. For distinct research questions known at launch, use an expansion batch when the questions feed one merged report (for example one decision) and an independent batch for separate deliverables. Wait to ask a question that depends on a finding.

### Quick Factual Question: Use `intelli_search`

For a fast answer with sources but no deep analysis. The source list holds up to `defaultUrls` (default 10) entries; when it follows the answer's citation numbering it also keeps any entry the answer cites by a higher number. A note under the list says when the answer's markers could not be matched to it. A search-grounded model can cite twenty or more. Read the summary; treat the source list as an index to follow up from, not as reading.

```
intelli_search(query="TypeScript 5.8 release date")
```

### Deep Research for a Coding Task: Use `intelli_research`

Always provide a `focusPrompt`. The extraction large language model (LLM) needs specific guidance; without it, extraction produces generic summaries. Translate the user's intent into a specific extraction focus.

#### Example: Learning a New Feature

```
User: "How do runes work in Svelte 5?"

intelli_research(
  query="Svelte 5 runes tutorial examples",
  focusPrompt="Extract the core rune concepts ($state, $derived, $effect), their syntax, and how they replace the old reactive declarations. Include migration patterns from Svelte 4."
)
```

### Planned Queries

When several questions are known before research starts, pass `queries` instead of `query`. Use `batchMode="expansion"` for related questions that need one answer, or `batchMode="independent"` for separate answers. A question that arises from a finding belongs in a later call. Give each entry a distinct query and an extraction focus. Top-level `focusPrompt`, `maxUrls` and `domains` apply to entries that do not override them.

```
intelli_research(
  batchMode="expansion", maxUrls=3,
  queries=[
    {query:"SQLite WAL read transactions", focusPrompt:"Identify when a reader's snapshot starts and ends."},
    {query:"SQLite WAL checkpoints", focusPrompt:"Explain how a long-running reader affects checkpoint progress."}
  ]
)
```

For separate deliverables, for example a backup note and a path-handling note, use `batchMode="independent"` with `queries=[{query:"SQLite online backup", focusPrompt:"Identify consistency guarantees."}, {query:"Python pure paths", focusPrompt:"List operations that do not touch the filesystem."}]`.

Read the completion count in the first line, and in a merged report the Per-Query Reports list, before assuming full coverage. Open a saved failure report or a capped member's report, then follow up on the missing question only. `[S1]` refers to the inventory of the report that cites it, not to the first source of every member. A member can list an extraction omitted from its model input. The merge model reads member summaries, while its reference check uses the full member extractions. To verify a merged claim, open the listed member's extraction.

If the merge is skipped or fails, use the per-query sections. If every entry raised an error, the call instead lists the individual reasons. To retain a batch before repeating a member query on the same UTC date, copy the batch and its member folders. The paths in the copied report still name the original cache files.

### Other Parameters

- `maxUrls`: `3` for quick targeted research, `10` (default) for broad research, `16` for exhaustive research. Pass at least `1`; the tool schema declares `minimum: 1`. The setting caps this at `maxUrls` (default 20). Requests above the cap are silently clamped; the runtime default and configured cap are unchanged.
- `domains`: Guide search toward given sources, for example `domains=["react.dev", "github.com"]`. This adds a `site:` filter and, with the web search tool enabled, an engine domain filter. It is guidance, not a hard boundary: returned URLs (uniform resource locators) are not checked against a local allowlist before fetching.

### Further Examples

#### Example: Infrastructure and Sysadmin Detail

```
User: "How do I set up podman rootless with systemd?"

intelli_research(
  query="podman rootless systemd unit configuration",
  focusPrompt="Extract the exact directory paths podman rootless uses for systemd units, the XDG_RUNTIME_DIR and DBUS_SESSION_BUS_ADDRESS setup, and the systemd --user enable commands. Include file paths."
)
```

#### Example: Debugging a Specific Problem

```
User: "Why is my Cloudflare Worker timing out on KV writes?"

intelli_research(
  query="Cloudflare Workers KV write timeout limits",
  focusPrompt="Extract KV write limits, timeout thresholds, storage limits, and any workarounds for bulk writes. Focus on hard numbers and error messages."
)
```

#### Example: Comparing Options

```
User: "Should I use Tailwind or Vanilla Extract for a new project?"

intelli_research(
  query="Tailwind CSS vs Vanilla Extract comparison 2026",
  focusPrompt="Extract pros/cons, bundle size benchmarks, DX tradeoffs, and migration costs. Note which claims come from official sources vs blog opinions."
)
```

#### Example: API Reference

An application programming interface (API) reference task needs exact signatures and options.

```
User: "How do I use the Defuddle `npm` package?"

intelli_research(
  query="defuddle npm content extraction usage",
  focusPrompt="Extract the API: install command, function signatures, options object, and output format. Include working code examples."
)
```

### When Search Results Mix Source Types

What the extraction prompt asks the model to retain depends on the source:

- **Official documentation or API reference:** exact signatures, types and version notes.
- **Blog posts or tutorials:** practical examples and caveats.
- **Forum threads:** the problem, proposed fix and qualifications.

Check code against the original page when exact syntax matters.

The collation instruction tells the LLM to flag contradictions and prefer sources in this order:

1. Official documentation
2. API reference
3. Tutorials
4. Blog posts
5. Forum threads

The instruction also retains useful practical examples and forum fixes; source priority is an instruction, not a guarantee of model compliance.

### Complex Multi-Angle Research: Use Manual Orchestration

For a different focus per URL (for example, comparing alternatives side-by-side), orchestrate step by step instead of using `intelli_research`:

1. `intelli_search(query)` to discover URLs.
2. Fetch the pages with a web-fetch tool if one is installed (`intelli-search` does not provide one), or with available shell or Hypertext Transfer Protocol (HTTP) tools. Pass the actual page content to the next step; a URL alone is insufficient.
3. `intelli_extract(url, title, content, query, focusPrompt)` to give each URL a different focus.
4. `intelli_collate(extractions, query)` to deduplicate and cache.

Example: researching "KV vs Durable Objects". Extract KV pages with `focusPrompt="Extract KV read/write patterns, consistency model, and latency characteristics"`. Extract Durable Objects pages with `focusPrompt="Extract the consistency guarantees, transaction API, and single-computer model"`.

When constructing a collation item from an extraction result, use the original `url` and `title`, plus `status: "success"`. Set `extraction` to the text below the result's `### Extraction:` heading, without the extraction-limit warning that can end it. Set `sourceType` from the first line of that text, checking in this order: a line containing `official doc` is `official docs`, `api reference` is `API reference`, `tutorial` is `tutorial`, `blog` is `blog post`, and `forum` or `stackoverflow` is `forum`, ignoring case; any other line is `unknown`. Set `truncated: true` when the result ends with the warning that extraction output reached `extractionMaxTokens`. If the search identified the URL as inferred from text, also set `inferred: true`.

If extraction fails, retain that source as a failed item with an empty `extraction`, an explicit `sourceType` such as `unknown`, `status: "failed"` and an optional bounded `error` string describing the failure. Failed items are listed for coverage but do not enter synthesis. Add no other fields: the source's currentness is not a collation input.

## Evidence and Provenance

The Source Assessment inventory is generated from successful, non-empty extractions, not the search model's citations. IDs such as `[S1]` identify those evidence entries; cross-links in the synthesis are not additional fetched pages. Read exact cache paths from the inventory rather than guessing numbered filenames. `Not cached` means no full-page file exists for that source. The checks establish reference consistency, not factual accuracy.

Manual `intelli_collate` treats its inputs as caller-supplied evidence. Supply one non-empty successful extraction per URL; the optional `searchSummary` is accepted for compatibility but does not enter synthesis. Provenance failures return an error before report writes and preserve any prior successful output. They are not automatically retried; a manual rerun repeats the paid stages.

## Using the Result

The `intelli_research` result contains a concise deduplicated summary. Use it directly. Read cache files only when the summary is insufficient for the task.

The tool output also includes a **📚 Related cached searches** section when semantically similar previous searches exist in the configured cache (`.search/` by default). These are discovered by an LLM judge that compares the current query against the cache index. The related searches are:
- **Supplementary:** The live search always runs. Cached results are offered as additional context.
- **Cross-Reference:** Read a previous `report.md` when live results are incomplete.
- **Prior Evidence:** Point to earlier research on the same topic when the live result needs checking.

Only reach into the cache when:
- The user asks about a specific source that needs re-examination.
- A complete code example is needed that was truncated in the summary.
- The summary seems contradictory and the original source is needed.
- The live results are insufficient and a related cached search may help.

### Failed and Incomplete Sources

A completed result can still have missing evidence. Check the **Failed Sources** list and truncation warnings before treating the report as complete. Fetch failures and extraction failures are separate counts; a saved full-page link exists only when that page was cached. When a result says pages were saved under `sources/`, read the one that matches the question before re-running research.

A truncation warning means generation stopped at the stage's output cap, shown by finish reason `length` or reported usage at the cap; it does not prove exactly where text stopped. Without either signal, the absence of a warning does not establish completeness. Do not present a warned-about extraction or synthesis as complete evidence.

Before repeating a billed call, check what this attempt saved:

- **Earlier report preserved:** this attempt saved no pages or extractions. Use the current failure message for diagnosis and the preserved report only as earlier evidence. Look under `attempts/attempt-*` for any attempt telemetry or rejected synthesis; a rejected synthesis is not evidence.
- **No links or all fetches failed:** use the search answer. When all fetches failed the result also lists up to ten failed URLs and their reasons. There is no new report.
- **Extraction failed with a new report:** follow the **Cache** line and the saved page path under **Failed Sources**. Read the page or pass its content to `intelli_extract`.
- **Collation failed with a new report:** open the failure report and read the saved extractions it lists.

For budget exhaustion, review the affected stage's token cap with the maintainer. Reasoning can consume that cap. A synthesis truncation warning names the cap of the selected response; no completed candidate passed validation. A failed cache judge does not invalidate completed research, and a lack of suggestions does not establish that no related report exists.

### Inferred Assets

The result's `Inferred Assets` table lists references guessed from search text, such as `install.sh` or `manage.py`, rather than cited. Each row gives the original token, the normalised URL it was fetched as, the fetch result (page, code file, text file, or nothing fetched with a reason) and the saved `sources/` path. When a fetched file may answer the question, read it, and treat it as a guess, not a citation. Check the final URL before relying on the content: "redirected to a different host" means the content came from another hostname, which is not evidence of a different organisation, and an alternate is a different representation, not a redirect. "Code file" classifies the media type or extension, not the language. `intelli_search` marks the same sources `(inferred from text, not a citation)`.

### Trimmed Collation Input

A **Collation input trimmed** notice means the synthesis did not see the full text of each listed extraction. Read each listed extraction file, at the path the notice gives, to recover the omitted text; re-running research does not recover it. A per-source trim names `collationSourceMaxTokens`; raising it sends more of one long page. A budget trim names `collationInputBudgetTokens`; raising it, or requesting fewer URLs, sends more overall. A source trimmed by both limits needs both raised: raising only the budget does not recover text removed by the per-source cap. Report the setting named on the notice's **Configuration** line to the maintainer rather than changing it.

## Follow Up from Cache

The cache defaults to `.search/<date>-<slug>-<hash>/`; native `cacheDir` settings can change its root. Use the path in the result's **Cache** line, or the preserved-report path in its failure message. A completed repeat on the same Coordinated Universal Time (UTC) date attempts to archive prior artefacts to a numbered sibling of that path (the **Cache** path with `.1` appended, then `.2` and so on). Archive failure is logged and can lead to in-place replacement; interrupted rotation can leave a partial archive. A degraded repeat preserves prior successful output; an `extraction-failed` or `collate-failed` repeat archives and replaces an earlier failure report. To retain evidence, copy the whole run folder before repeating the query. Read the named files under the copied `sources/` or `extractions/`, not at the original paths.

The following are path examples for `read`, not shell commands. List the directory first and choose an exact filename; `read` does not expand shell globs.

| Need | Path Relative to Returned Cache Entry |
|------|---------|
| Quick refresher on one source | `extractions/<exact-file>.md` |
| Full original page content | `sources/<exact-file>.md` |
| Collated overview | `report.md` |
| Per-stage outcomes for this folder's report | `meta.json` |
| Outcome of a failed repeat beside a preserved report | `attempts/attempt-<exact-folder>/meta.json` |
| Synthesis rejected by source validation (diagnosis only) | `rejected-synthesis.json`, or the path the result names |
| Re-fetch a single URL fresh | Use an installed web-fetch tool or shell/HTTP tools; `intelli-search` provides no standalone fetch tool |

## How It Works

The following stages execute inside the research tool.

`intelli_research` runs a 5-stage pipeline inside a single tool call:

1. **Search:** a search-grounded model (default [_Perplexity Sonar_](https://docs.perplexity.ai)) returns a synthesised answer with prose links, merged with recognised provider-supplied `url_citation` annotations recovered from the response body. Harvesting is best-effort and does not establish every source consulted. Harvested citations join the candidate URL list before page selection and the `maxUrls` cap; not every discovered source is fetched.
2. **Fetch:** Each page is fetched and cleaned to Markdown via [_Defuddle_](https://github.com/kepano/defuddle) (strips nav, ads, sidebars).
3. **Extract:** A configurable LLM (default [_MiniMax_](https://minimax.io) M3 via [_OpenRouter_](https://openrouter.ai)) pulls out only the content relevant to the query. A ≈50K-char page becomes ≈3-5K chars of focused extraction. The source-type instructions above guide what the model retains.
4. **Collate:** Another LLM call deduplicates across extractions and produces one concise summary. The model is instructed to flag conflicts and use the source order above.
5. **Cache Suggest:** An LLM judge finds semantically related previous searches in the configured cache and surfaces them as a supplementary `📚 Related cached searches` table. The pipeline awaits the judge under the configured timeout and retry policy; judge failure is logged without discarding completed research.

The agent receives the synthesis plus source and cache appendices, with brief `Stage X/5` progress text during execution. `collationMaxTokens` bounds synthesis output, not the appended material; the result has no fixed token length. Citation settlement, supplementary downloads and the cache judge can add latency. The judge is awaited under configured timeout/retry policy; failure is logged without discarding completed research, while cancellation still propagates.

<a id="why-extract-before-collate"></a>
### Extraction Before Collation

Per-page extraction bounds collation input and keeps context use and cost manageable across model choices. As an illustration, eight fetched pages multiplied by ≈50K chars each equals ≈400K chars; compressing each independently gives the collation model ≈32K chars total. Eight pages illustrates the design, not the ten-page default.

This is also why `focusPrompt` matters. It tells the extraction LLM what to keep from each 50K-char page. Without guidance, it extracts generically and the collation has less signal to work with.

## When Not to Search

- Writing or editing code already in the project.
- General programming concepts that need no current external evidence.
- Refactoring or debugging with full context available.
