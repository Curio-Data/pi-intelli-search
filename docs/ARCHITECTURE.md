# Architecture

The native `Pi` extension and the standalone Model Context Protocol (MCP) server run the same research engine. For either host, the central question is what evidence reaches the model that writes the report. Finding a link, fetching its page and sending an extraction to the model are three different events. The source inventory and trimming notices identify available evidence and omissions. A citation points to material to inspect; it does not prove which passage the model relied on.

## Engine and Adapters

The engine chooses pages, prepares model requests, checks the references in a synthesis and saves the results. Each adapter supplies a way to call models, a workspace for the files and a way to report progress and errors. The native adapter uses [`Pi`](https://github.com/earendil-works/pi)'s settings, authentication and model registry. The standalone adapter uses its own configuration and an [_OpenRouter_](https://openrouter.ai) account. Host plugins launch the standalone server rather than implementing a third research pipeline. The [component inventory](COMPONENTS.md) identifies the libraries each package uses.

## Pipeline Overview

`intelli_research` searches for candidate sources and fetches the selected pages. An extraction model reads each page in light of the question. A synthesis model then combines those extractions into a report. The engine checks its references and supplies the source inventory. After fresh research, it can also suggest related reports already in the cache. These are direct stages of one operation; neither adapter needs a host facility for calling one tool from another.

<p align="center">
  <img src="images/07B.png" alt="The five research stages: search, fetch, extract, collate, then suggest related cached reports." width="800" />
</p>

The Sonar search label, the two MiniMax M2.7 default labels and the native authentication route show the configuration when the illustration was drawn. For the current choices see [Native Models and Authentication](#native-models-and-authentication).

<a id="fetch-strategy-compare-dont-guess"></a>
### Fetch Variant Selection

The same page can have a useful Hypertext Markup Language (HTML) version but a cluttered Markdown version, or vice versa. The fetcher tries two approaches in parallel. One requests the page directly and uses [_Defuddle_](https://github.com/kepano/defuddle) to convert HTML to Markdown. The other requests `text/markdown` and, if negotiation fails, looks for a declared Markdown alternate. When both yield content, the engine scores length, document structure and navigation clutter. The score selects a representation; it does not establish that it is complete.

Markdown and supported text or code responses can be read directly. If HTML cleanup fails, basic document text can still be usable. Unsupported binary responses, including PDF files, are rejected. A failed alternate does not disqualify a usable direct response.

The requested address identifies the source throughout the report. `alternateUrl` identifies a discovered Markdown representation. `finalUrl` records a different address from which the selected content was served, whether because the engine selected an alternate or followed a redirect. Relative links in HTML resolve against the document's base rather than the address used to file the source.

### Inferred Assets

A search answer can mention `install.sh` without linking it. The string could be a filename, but `.sh` is also a top-level domain. The engine can try `https://install.sh` rather than discard a potentially useful source. It ranks such guesses after explicit links and provider citations so a guess cannot take a cited page's place when the page budget is small.

The **Inferred Assets** table shows what the search text said, which address was tried and what it returned. A source file is listed only if this run saved one. A usable response establishes what that address served, not that it was the site the search model meant. See [Reading a Research Report](RESEARCH-RESULTS.md#inferred-assets) for the labels and saved paths.

<a id="why-per-page-extraction-before-collation"></a>
### Per-Page Extraction Before Collation

Even after HTML cleanup, ten pages of ≈50,000 characters each would put ≈500,000 characters into a single synthesis request. Instead, the extraction model reads each page separately and selects material relevant to the question. A `focusPrompt` such as “keep the form validation patterns and error messages” guides that selection before details are lost.

For example, ten extractions of 3,000 to 5,000 characters give the synthesis model 30,000 to 50,000 characters of text before metadata. Actual lengths vary; the [collation input budget](#collation-input-budget) controls how much reaches the model.

### Extraction Budgets and Partial Failures

`extractMaxChars` limits how much page text the extraction model reads. It does not shorten the fetched representation saved in the cache. `extractionMaxTokens` limits the model's output. On models that count reasoning against this allowance, the model can exhaust it before writing any visible text.

If no attempt yields text for a page, extraction fails for that page alone. Other pages can still contribute to the report. A warning identifies text that reached the provider's output limit; the absence of a warning does not establish that the extraction included every relevant passage. If this attempt saved its files, a page that failed extraction can still be read from its saved representation. A page that failed to fetch has no copy from this attempt.

<a id="output-budget-retry"></a>
### Retries When a Model Reaches Its Output Limit

During research, a model can use its output allowance on reasoning before it returns any text. If a page extraction is empty and the engine detects that the allowance was exhausted, it can repeat the call with more tokens. An empty answer alone does not trigger a larger attempt. If the model has already returned some text at the limit, the engine keeps it and warns that it may be incomplete.

The final report is handled differently. Even if the model returns text, reaching the output limit can leave the synthesis unfinished. The engine can try again with a larger allowance while keeping earlier answers. It first checks the references in answers that showed no sign of reaching the output limit. If none passes the reference checks, it checks the truncated answers, longest first. A truncated answer that passes can still be used, with a warning; if none passes, the run follows the [failure-report policy](#failure-reports).

By default, the first call allows 8,000 output tokens and 120 seconds. `outputBudgetRetries` controls the number of larger attempts. With the default of two, the next allowances are 16,000 tokens and 240 seconds, then 32,000 tokens and 480 seconds, if the model's limit permits. The time allowance grows with the token allowance, up to four times the initial timeout. The three allowances total 14 minutes before transport retries; this is neither an expected duration nor a deadline for the run. A timeout or temporary provider failure can trigger a separate retry at the *same* token limit. The `intelli_extract` and `intelli_collate` tools do not make larger-budget retries.

A larger attempt must offer at least 25% more tokens to justify another paid call. For example, with a reported model limit of 16,384 tokens, the engine can go from 8,000 to 16,000, but skips a third call for just 384 more tokens. The reported model limit and the shared ceiling of 128,000 tokens constrain increases; a lower reported model limit does not reduce the initial request. See the [retry schedule](../src/core/output-budget.ts) for the calculation and [model output limits](PI-CONFIGURATION.md#model-output-limits) for native configuration.

### Collation Input Budget

Two limits govern the evidence delivered for synthesis. `collationSourceMaxTokens` limits the text any one extraction can contribute. `collationInputBudgetTokens` limits the combined source entries, including their titles, addresses and other metadata. The planner estimates four characters per token rather than using the provider's tokenizer. For the aggregate limit, it counts text as it appears in the JavaScript Object Notation (JSON) request: a newline, for example, needs two characters when escaped. Neither limit changes the saved extractions.

If individually capped sources still exceed the aggregate budget, the engine works towards an equal share of the remaining text allowance for each source. It shortens inferred sources before cited ones and longer texts first within each group. If an equal share would leave fewer than 400 request characters, it first drops lower-ranked sources, starting with inferred ones. Where possible, cuts fall between paragraphs, lines, sentences or words rather than inside links or code examples.

The **Collation input trimmed** notice identifies what was shortened or omitted, which limit applied and where the full extraction can be read. An extraction can appear in the report's inventory even when none of its text reached the model. Reading the named file recovers the omitted detail without paying for another call. For the accounting and cut rules, see the [input planner](../src/core/collation-budget.ts).

### Collation Evidence

The synthesis model receives the question and the successful extraction text that fits the budget, with source identifiers and metadata. The search answer guides discovery; neither that answer nor the cache paths enter the synthesis request. Inferred addresses are labelled as guesses. After synthesis, the engine supplies the **Source assessment** and file paths from the run's actual sources.

In ordinary prose, a citation such as `[S2]` must identify a source delivered to the model. A link must identify one of those pages or occur in the delivered text. A cross-link within a page is not evidence that the linked page was fetched. The validator distinguishes prose from code examples and rejects invented source inventories and numbered cache references. These checks make a claim inspectable; they cannot establish that the cited passage supports it.

A failed reference check does not itself trigger another model call. Research can use another answer it already obtained during an output-budget retry. If none passes, it follows the failure policy below. Manual `intelli_collate` returns an error instead. For manual collation the evidence is caller-supplied; **Not cached** means no corresponding full page was supplied. The optional `searchSummary` is not synthesis evidence.

### Failure Reports

A failed stage can still leave evidence worth reading. What survives depends on where research stopped:

| Outcome | What the Current Attempt Can Provide |
|---|---|
| `no-links` | Search answer, but no usable links and no new report. |
| `fetch-failed` | Search answer and up to ten failed addresses with their errors. No new pages or report. |
| `extraction-failed` | Pages were fetched but none yielded an extraction. A new failure report, when saved, lists the pages and reasons under **Failed Sources**. |
| `collate-failed` | Some extractions succeeded but no synthesis was accepted. A new failure report, when saved, identifies the reason and the saved extractions. |

A failed attempt must not displace a usable report. The engine checks the existing report under the cache lock, so the protection also applies if a concurrent run just succeeded. If an extraction or collation failure finds a successful or unreadable report, it leaves it in place. The result names the earlier folder, not a new report path, and the current attempt's pages and extractions are not saved. A report marked as a failure on its first line can instead be archived and replaced. A newly saved failure report is not indexed for cache suggestions.

When source validation rejects nonempty synthesis text, research also tries to save the text and rejection reasons in `rejected-synthesis.json`, beside the failure report or in the separate attempt folder. The result names this file only if it was written. It is diagnostic material, not accepted evidence. See [Extraction Diagnostics](RESEARCH-RESULTS.md#extraction-diagnostics) for the recovery options.

### Cache Suggest (Stage 5)

After a completed single-query run, the extraction model can compare the question with up to 20 recent eligible entries from the configured cache index. If at least one batch member completed, the batch can make one comparison using its combined questions, excluding the batch and its members. Its suggestions link to earlier reports; they neither replace the live search nor supply evidence for its synthesis. The tool waits for this call under the model timeout and retry policy. A failed judge can therefore add latency, but does not invalidate completed research. A valid empty match list is different from a judge that could not return a usable answer.

After successful synthesis the engine can also look for supplementary `llms-full.txt` documentation on the hostnames it fetched. These files are saved raw for offline consultation. They were not read by the model that wrote the report. See [Supplementary Documentation](RESEARCH-RESULTS.md#supplementary-documentation).

### Batch Research

Each question in a batch has its own search and page budget. One question can yield a report even if another finds no usable sources. Before starting any entry, the engine checks the required models. `batchConcurrency` limits how many questions run at once; `batchExtractionConcurrency` limits how many pages can be extracted across them. Entries also share the optional extraction throttle. One question's failure does not cancel the others, but cancelling the tool cancels the batch.

Independent mode returns the results in the order requested. Expansion mode also tries to combine the summaries of at least two completed entries. If their combined request exceeds the input budget, it skips the merge rather than silently shortening the summaries. A skipped or failed merge leaves the per-query results available.

The merge model reads member summaries and a combined source list. Its references are checked against the full successful member extractions, including text withheld by a member's input budget. A merged reference can therefore pass without showing that the merge model saw the supporting passage. A page selected by several questions appears once in the merged inventory, with an extraction for each question that used it. To verify a merged claim, consult the relevant member's evidence.

The batch manifest records individual outcomes and available paths. Only an accepted merge can publish a separate batch report. Member paths refer to the folders at batch completion; they do not follow a later rotation. See [Same-Day Repeats of Batch Members](RESEARCH-RESULTS.md#same-day-repeats-of-batch-members) before repeating a query whose evidence must be retained.

## Dependency Boundary

The core knows neither how a host authenticates nor how it displays a tool call. It receives resolved settings, model access, paths, progress, cancellation and diagnostics from the adapter. It returns the operation text, structured details and outcome. This lets both adapters use the same evidence and cache rules without requiring standalone installations to load `Pi`. Known fetch-library diagnostics are suppressed only within the affected asynchronous work; unrelated operations retain their own diagnostics.

<a id="provider-and-model-choices"></a>
### Native Models and Authentication

`Pi`'s model registry resolves credentials and endpoint overrides and puts the system prompt into the form the provider expects. The extension requires that registry interface rather than opening a separate provider connection. The native defaults are [_Perplexity Sonar_](https://docs.perplexity.ai) for web search and [_MiniMax_](https://minimax.io) M3 for extraction and synthesis through OpenRouter. The roles can be configured independently. See [Native Model Configuration](PI-CONFIGURATION.md#model-configuration) for alternatives, including a chat model with a web search tool.

<a id="harvesting-citations-from-the-response-body"></a>
### Native Citation Harvesting

Some providers send source addresses in `url_citation` annotations rather than links in the answer. The normalised native chat response does not retain those fields. The extension therefore reads annotations from provider stream events as they arrive. When collecting citations it also reads a copy of the Hypertext Transfer Protocol (HTTP) response. This second route supplies citations on older supported hosts that do not expose the event hook. Both routes deduplicate addresses and keep each attempt separate, so late data from a failed call cannot add a citation to a successful retry. Recovery is best-effort, with a bounded wait of two seconds for background reads.

Research gives explicit links in the answer priority over annotation-only addresses, then considers inferred addresses. Citations expand the set of candidate pages; they neither prove that a page was fetched nor enumerate every source the search provider consulted. For the numbering in a quick search answer, see [Numbered Search Sources](RESEARCH-RESULTS.md#numbered-search-sources).

<a id="custom-model-registration"></a>
### Native Model Registration

At the first session start for an extension instance, the adapter adds missing Sonar entries to `models.json` in the active `Pi` agent directory. It preserves existing definitions and refreshes the registry when it adds entries. Invalid or unreadable files are reported without replacement.

Registration cannot depend on a personalised provider catalogue: a first offline launch might not have one. The entries make model names available to `Pi`, not necessarily to the account. The trade-off is that context and output limits are registered metadata, not measurements of the current route; registered token prices also omit Sonar's separate search fee. See the [`Pi` 1.2.0 audit](COMPATIBILITY.md#pi-120-verification-2026-10-13) for how custom entries interact with catalogue personalisation.

<a id="rate-limit-resilience"></a>
### Native Rate-Limit Resilience

A `429` response can produce a rate-limit notice in the interactive footer. When `Retry-After` specifies a delay or an HTTP date, the native notice shows the remaining seconds. Recovery is separate: research backs off for transient failures, varies the delay between attempts and honours a recovered `Retry-After` hint within its configured bounds. Native provider retries are disabled so that only one policy decides whether to repeat the call. A permanent credential or billing error is not remedied by waiting.

The timeout covers the streamed body as well as the headers: a provider can return a successful HTTP status and then stop sending data. Cancelling the tool aborts the call rather than waiting for its timer. Research can also repeat a search that returned a valid answer but no usable links. This is a new search, not a transport retry. The native quick search, manual extraction and manual collation tools each use one model attempt without the application's timer. The standalone server applies its configured model-call policy to those tools as well.

<a id="working-indicator-and-progress-bar"></a>
### Native Working Indicator and Progress Bar

Interactive `Pi` shows the current research stage and, during extraction, how many pages have settled. Progress is not a verdict on the evidence: a finished page may have failed. The extension restores the default indicator when the call ends and shows elapsed time if the host supplies it and it is at least one second.

### Standalone Adapter

The standalone server calls OpenRouter without streaming. It checks selected models against the provider catalogue before inference, including whether the model advertises capabilities its role needs. A successful catalogue check establishes neither account access nor available credit. Generic registration requires explicit configuration and workspace paths. The Codex and DeepSeek Harness launch modes instead offer model defaults and a shared per-user configuration directory. See the [server guide](MCP.md) for credential and workspace selection.

### Protocol Serving

The server exposes the four shared tools over standard input and output. Standard output carries protocol messages; diagnostics go to standard error. A protocol connection establishes that the host can communicate with the server, not that a model call will succeed. For example, a defective selected configuration file can leave all four tools visible; calls report the error until the repaired file loads. A loaded configuration or inherited environment change needs a restart. A replacement key in the selected credential file takes effect on the next call if the environment key is empty or unset.

One operation runs at a time per server. Up to eight more can wait; cancelling a queued request prevents it from starting. A batch counts as one operation even though several entries can run concurrently. A client can request progress notifications and cancel an active call. Closing standard input or receiving a shutdown signal aborts queued and active work. Successful and degraded results carry equivalent operation text in `content` and `structuredContent.text`; a host may display only a preview.

### Host Plugins

The [_Claude Code_](https://code.claude.com/docs/en/plugins), [_Codex_](https://developers.openai.com/codex/plugins) and [_DeepSeek Harness_](https://github.com/deepseek-ai/deepseek-harness) plugins provide host-specific launch and skill registration around the standalone server. Their published launchers pin the exact server version. The bundles contain neither pipeline code nor credentials. Claude Code and Codex use repository marketplaces. DeepSeek Harness uses an npm bundle installed into a profile and exposes the tools under `mcp__intelli__`. The [compatibility record](COMPATIBILITY.md#host-plugins) distinguishes installation, tool discovery and paid research checks.

## Source Code Structure

| Design Question | Implementation |
|---|---|
| What does the host supply? | [Core contracts](../src/core/contracts.ts), [native context](../src/native-operation-context.ts) and [standalone runtime](../packages/mcp/src/runtime.ts) |
| What runs for one question or a batch? | [Research](../src/core/operations/research.ts), [batch scheduling](../src/core/operations/batch-research.ts) and [expansion merge](../src/core/operations/batch-merge.ts) |
| What evidence reaches the model and which references pass? | [Input budget](../src/core/collation-budget.ts), [model messages](../src/core/messages.ts) and [provenance checks](../src/core/provenance.ts) |
| What happens after a failed request? | [Transport policy](../src/core/llm.ts) and [output-budget retries](../src/core/output-budget.ts) |
| What gets stored? | [Cache writer](../src/core/cache.ts), [paths](../src/core/paths.ts) and [telemetry schema](../src/core/telemetry.ts) |
| How are packages assembled? | [Standalone build](../scripts/build-mcp.mjs) and [plugin generator](../scripts/generate-plugin-bundles.mjs). Third-party runtime dependencies remain external to the standalone bundle. |

<a id="cache-structure"></a>
## Cache Writes and Rotation

Repeating a query on the same Coordinated Universal Time (UTC) date selects the same live directory. Its name combines the date, a readable query stem and six hexadecimal characters from a Secure Hash Algorithm 1 (SHA-1) hash of the full query. The hash reduces collisions without guaranteeing uniqueness. See the [cache layout](RESEARCH-RESULTS.md#cache-structure) for the contents of a run.

A completed repeat tries to move the previous report, numbered sources, extractions and diagnostics to a sibling folder with `.1`, `.2` or a later suffix. Supplementary `llms-full-*` downloads stay in the live folder. The engine tries to update references in the archived report, but some can still name the live directory, for example after an unclosed code fence in a failure report. Rotation moves individual files. A failed or interrupted move can leave a partial archive, and a new run can replace files in place. To retain evidence, copy the whole run folder before repeating the query and read the named files from that copy.

Writers take short locks and replace individual files atomically. Readers do not take those locks, so a reader opening several files during a refresh is not guaranteed to see one consistent generation. A degraded repeat follows the [failure-report policy](#failure-reports).

### Physical and Display Paths

File writes, cache indexes and locks use paths resolved against the session workspace. The path shown to the reader can differ: the native adapter can display `.search/<run>/`, while the standalone server gives absolute cache paths. Native configuration can use absolute or parent-relative cache roots. The standalone server instead validates that its cache stays within its workspace; its checks are not a sandbox against concurrent changes to the filesystem.

Supplementary downloads use separate directories under `.staging/` in the configured cache. A slow download therefore does not hold a publication lock. The engine waits for the download writers before attempting cleanup, including on cancellation. A staging or cleanup error is logged without invalidating the synthesis; failed cleanup can leave an abandoned directory.

### Telemetry Sidecar

The local `meta.json` file describes one research attempt. Read `outcome` first: a completed synthesis, for example, can still include failed pages. A stage the run never reached can retain default counters. Completed and degraded runs attempt to write the sidecar; cancellation, an exception or a write failure can leave none. Counting sidecars counts records found, not every tool call. When a report is preserved, the current attempt's record belongs under `attempts/attempt-<id>/`, not beside the earlier report as its `meta.json`.

| Field Under `stages` | How to Interpret It |
|---|---|
| `search.annotationsHarvested` | Recovered provider citations, including addresses already in the answer or beyond the page cap. It does not count extra pages fetched. Zero does not identify why no citation was recovered. |
| `fetch.succeeded`, `fetch.failed`, `fetch.winners` | Fetch outcomes and selected representations: `defuddle`, `defuddle-fallback`, `markdown` or `text`. An extraction failure is not a fetch failure. |
| `extract.totalInputCharsApprox` | Page text counted up to the input cap once per fetched page. Excludes prompt wrappers and repeat calls. It measures text volume, not billed tokens. |
| `extract.truncated`, `collate.truncated` | A count of retained extractions, or a flag for the selected synthesis, with an output-limit signal. Absence of a warning does not establish completeness. |
| `extract.failureReasons` | Separates extractions that exhausted their allowance from other extraction failures. |
| `extract.budgetRetries`, `collate.budgetRetries` | Additional attempts with larger token allowances, not retries after transient transport failures. `collate.budgetRetried` also flags when synthesis used this policy. |
| `collate.summaryChars`, `collate.error`, `collate.inputBudget` | Synthesis length excludes the generated inventory. A failed synthesis can still record a reason and input reductions. Before/after lengths are extraction characters, not tokens; trimmed and dropped sources are counted separately. |
| `extract.provider`, `collate.provider` | Observed serving routes. The extraction field is present when available observations agree; it does not identify a route for every page. |
| `cacheSuggest.ran`, `cacheSuggest.degraded` | An attempted judge that throws can leave `ran: false` and `degraded: true`. A valid empty match list is not a failure. |

`schemaVersion` identifies the record format; `extensionVersion` identifies the emitting adapter version. Interpret missing optional fields against that version and the stages reached. The [schema](../src/core/telemetry.ts) gives the full field inventory. The [session analyser](../scripts/README.md) summarises the records it finds.

A batch member records its position and successfully fetched addresses. The separate `batch-meta.json` records entry outcomes, timing and concurrency. The batch `outcome` describes how many entries completed, not whether an expansion merge succeeded. Read `merge.outcome` for the latter. Merge `outputChars` measures accepted output, and `contradictions` and `gaps` count items the model listed, not independently verified disagreements or omissions.

The sidecars send no telemetry over the network, but the full query and, for batch members, fetched addresses can be sensitive. Ordinary research still calls external services. `disableTelemetry` suppresses the member and batch sidecars, not reports, manifests or rejected-synthesis diagnostics.

## Cost Estimate

The [September 2026 estimate](BENCHMARKS.md#decision-recorded) was ≈$0.09 for a Sonar search, ten MiniMax M3 extractions, one synthesis and one cache-suggestion call, without retries. The later planning example assumed ≈50,000 characters per fetched page. A fresh workspace without eligible reports makes no suggestion call. The benchmark measured extraction characters; the cost estimate projected token usage separately. It excludes the host agent's own inference and is neither a live quote nor a spending limit.

Long pages increase the text sent to extraction. The default `extractMaxChars` allows 400,000 characters per page, eight times the estimate's assumption. Larger-budget retries can increase output allowances too: the default three attempts together allow up to seven times the initial token cap before any transport retries. An allowance is not a charge for tokens actually used.

In a batch the page budget applies per question: five entries at `maxUrls: 3` can select fifteen pages. The extraction pool controls simultaneous calls, not their number. Expansion can add a merge call; eligible cache history can add a suggestion call. For the settings that control those costs, see the [research tuning reference](TUNING.md).

### Native Session Usage

On `Pi` 1.8.0 and later, the native adapter uses `ExtensionAPI.appendUsage()` to record a session usage entry for each successful internal model call that returns complete usage. Recording is best-effort. The entries are added to the session as accounting records, not as chat messages or model input, and are included when the host saves the session. They contribute to footer cost, session statistics and the `/session` per-model breakdown when displayed. Output-budget retries that return complete usage count separately; failed transport calls have no record through this path. The extension does not also attach those calls to the tool result's usage field, so the two accounting channels cannot double count them.

In the per-model breakdown, these native entries are grouped by the provider and model configured for the internal call. A row combines extension and agent-loop calls when the agent-loop response reports the same provider and model identifier configured for the internal call. If the provider reports a different response model identifier, the host lists that response under the reported identifier. The record's `kind` is not displayed. Costs come from the host's usage records and are not a reconciled provider invoice. A recorded total can be a catalogue estimate rather than a provider-reported charge.

Each extension registration binds its own recorder, so concurrent SDK sessions cannot charge one another. The native model client records through the documented `ExtensionAPI` rather than `ExtensionContext`, which neither declares nor implements the method in 1.8.0. Older hosts omit the recorder. Calls with missing or incomplete host usage objects are omitted. A fully shaped host object can contain zeroes for unreported provider fields; zero does not establish a free call. An accounting failure does not invalidate a completed research result. Usage from a call that completes after its session has been replaced is not recorded. The standalone server and local telemetry sidecar schemas are unchanged.
