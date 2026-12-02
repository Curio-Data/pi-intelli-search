# Research Tuning Reference

Use this reference to limit how many pages a question can select, how much text reaches each model, or how long a request can run. The native `Pi` extension and the Model Context Protocol (MCP) server use the same [engine defaults and integer ranges](../src/core/defaults.ts). The DeepSeek Harness bundle launches the MCP server; it does not have a third set of tuning parameters.

For where to put a setting, see [native settings](PI-CONFIGURATION.md#settings) or [MCP tuning](MCP.md#tuning). The tables below describe individual settings, not complete configuration files. Model selection, credentials and host deadlines belong to the host configuration.

## Pages and Parallel Work

A page budget applies to **one question**, not the whole batch. Five questions capped at three pages each can select fifteen pages. Reducing concurrency runs fewer operations at once; it does not reduce the number of pages each question can select.

| Setting | Default | Integer Range | Effect |
|---|---:|---|---|
| `defaultUrls` | 10 | 1 to 100 | Candidate pages per question when the request omits `maxUrls`, still bounded by the configured `maxUrls`. Independently limits the ordinary quick-search source list; a matched higher-numbered citation can still appear. |
| `maxUrls` | 20 | 1 to 100 | Maximum candidate pages per research question, not a cap on quick-search sources. MCP also [validates the default against this cap](MCP.md#tuning). Not a limit on network requests: one page can have alternate representations. |
| `maxBatchEntries` | 10 | 2 to 100 | Maximum questions accepted in one batch. |
| `batchConcurrency` | 4 | 1 to 32 | Maximum questions running at once within a batch. |
| `fetchConcurrency` | 4 | 1 to 32 | Maximum pages fetched concurrently **per running question**. |
| `extractionConcurrency` | 4 | 1 to 32 | Maximum page extractions running at once for a single question outside a batch. |
| `batchExtractionConcurrency` | 8 | 1 to 32 | Shared extraction slots across all questions in a batch, in place of `extractionConcurrency`. |
| `minRequestIntervalMs` | 0 | 0 to 120,000 | Minimum interval in milliseconds between new extraction calls in a research run. Batch entries share the throttle. Zero disables pacing; it does not pace searches, synthesis, transport retries or separate runs. |

## Model Input and Output

An input limit changes what a model gets to read. An output allowance changes how much it can produce, including reasoning tokens on models that charge them against that allowance. Increasing the output cap cannot recover a passage the model never received. See [Truncated or Trimmed Results](RESEARCH-RESULTS.md#truncated-or-trimmed-results) to decide which saved file to read before repeating a call.

| Setting | Default | Integer Range | Effect |
|---|---:|---|---|
| `extractMaxChars` | 400,000 | 1 to 2,000,000 | Maximum prefix of page text sent for extraction, whether fetched during research or supplied to `intelli_extract`. At four characters per token the default represents ≈100,000 tokens; the actual count depends on the tokenizer. Does not shorten the saved page. |
| `extractionMaxTokens` | 8,000 | 16 to 128,000 | Initial output allowance in tokens per extraction. Research keeps nonempty text that reaches the limit, with a warning. |
| `collationSourceMaxTokens` | 32,000 | 256 to 128,000 | Estimated input tokens allowed from any one extraction during synthesis. Can shorten the text sent to the model without shortening the saved extraction. |
| `collationInputBudgetTokens` | 221,000 | 10,000 to 1,000,000 | Estimated input tokens for extractions and their headers together. Excess text is shortened or omitted with a notice. An expansion batch skips the merge if the combined merge request exceeds this budget. |
| `collationMaxTokens` | 8,000 | 16 to 128,000 | Initial output allowance in tokens for synthesis. Does not bound the source inventory or cache paths added to the report afterwards. |
| `outputBudgetRetries` | 2 | 0 to 5 | Maximum larger-budget retries during research for an empty extraction that reached its cap or a synthesis that reached its cap. Zero disables these retries. Increasing the allowance remains subject to the model's limit. |

The default collation input allowance was sized for a 256,000-token context, reserving ≈3,000 tokens for overhead and 32,000 for the largest default synthesis attempt. It is not a measurement of the selected model's context. The input planner estimates tokens from characters. Leave room in the selected model's context for prompts and the largest enabled output attempt. See [Collation Input Budget](ARCHITECTURE.md#collation-input-budget) for the estimate and [output-limit retries](ARCHITECTURE.md#output-budget-retry) for the conditions and scaled timeouts. Standalone calls to `intelli_extract` and `intelli_collate` do not make larger-budget retries.

## Timeouts and Retries

Distinguish a failed request from a successful search that found no usable links. They have separate attempt limits. Neither setting extends a host's deadline for the whole tool call. The native one-shot tools and the MCP server differ in [which calls use the model timeout and transport retries](MCP.md#tuning).

| Setting | Default | Integer Range | Effect |
|---|---:|---|---|
| `fetchTimeoutMs` | 20,000 | 1 to 600,000 | Milliseconds allowed for a fetch request, not the whole fetch stage. |
| `llmTimeoutMs` | 120,000 | 1 to 600,000 | Initial timeout in milliseconds per model attempt. A larger output-budget attempt can receive more time. |
| `llmRetryAttempts` | 3 | 1 to 10 | Total attempts for a model request after transient errors, including the first. Set to 1 for no transport retry. |
| `retryBaseDelayMs` | 1,500 | 0 to 120,000 | Base delay in milliseconds for randomised exponential backoff after transient errors. Also the fixed wait before another search after a valid answer returns no usable links. |
| `retryMaxDelayMs` | 20,000 | 0 to 120,000 | Maximum delay in milliseconds for a single backoff or a provider's `Retry-After` hint. |
| `searchRetryAttempts` | 2 | 1 to 10 | Total research search-stage attempts, including the first. Another search is made if a valid response yields no usable links. |

## Fetching and Saved Files

| Setting | Default | Effect |
|---|---|---|
| `browserFingerprint` | `chrome_145` | Browser profile used to fetch pages. MCP accepts only the verified default; native `Pi` can select other profiles supported by its fetch library. |
| `cacheDir` | `.search` | Directory for reports, source text and diagnostics. MCP requires a workspace-relative directory without traversal. Native `Pi` also accepts absolute and parent-relative paths. |
| `disableLlmsFullDiscovery` | `false` | Set to `true` to skip [supplementary documentation](RESEARCH-RESULTS.md#supplementary-documentation) probes and downloads after synthesis. Does not disable ordinary page fetching. |
| `disableTelemetry` | `false` | Set to `true` to suppress new `meta.json` and `batch-meta.json` records. It does not suppress the report, sources, batch manifest or traffic to model providers. See [Local Telemetry](RESEARCH-RESULTS.md#local-telemetry) for the recorded query and batch browsing history. |

## Web Search Tool

`searchWebSearch` enables [_OpenRouter_](https://openrouter.ai)'s `openrouter:web_search` tool for the search model. It is off by default. A supplied object replaces the default block rather than merging with it. For example, setting only `enabled: true` does **not** send the default block's result count or reasoning effort.

| Field | Default Block | Values and Effect |
|---|---|---|
| `enabled` | `false` | Boolean. Enable the server tool for a compatible OpenRouter chat model. MCP requires this field when the block is supplied. |
| `engine` | `auto` | `auto`, `native`, `exa`, `parallel`, `perplexity` or `firecrawl`. Automatic selection leaves the engine choice to OpenRouter. |
| `maxResults` | `8` | 1 to 25 results per server-tool search. If omitted from a supplied block, no result-count override is sent. Neither this limit nor `maxUrls` is a spending limit. |
| `searchContextSize` | Unset | `low`, `medium` or `high`; whether the engine uses the context size depends on the engine. |
| `allowedDomains` | Unset | Hostnames to include in search. Combined with per-call domains; not a network allowlist for the page fetcher. |
| `excludedDomains` | Unset | Hostnames to exclude from search. |
| `reasoning` | `minimal` | `minimal`, `low`, `medium` or `high`. Falls back to `low` when omitted from a supplied block. |

MCP rejects unknown fields, engines and invalid values. It accepts at most 100 hostnames per list, rejects `maxResults` above 20 for `perplexity`, and rejects simultaneous nonempty allow and exclude lists for `perplexity` and `firecrawl`. When the web search tool is enabled with either engine and a nonempty `excludedDomains` list, a nonempty `domains` list for the search is rejected even when the configuration file alone passes validation. For native model selection and how `Pi` handles supplied values, see the [native web search example](PI-CONFIGURATION.md#openrouter-web-search-server-tool).
