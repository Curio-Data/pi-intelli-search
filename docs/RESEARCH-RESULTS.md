# Reading a Research Report

Start with the tool result. If it names a report for this run, open `report.md` and follow its source inventory to the saved evidence. Check the failed-source, truncation and trimming notices before drawing a conclusion that depends on complete coverage. Some outcomes return a search answer without a new report. If the result says an earlier report was preserved, its files belong to that earlier run.

## Numbered Search Sources

A quick `intelli_search` lookup returns an answer and a Sources list, not a cached research report. The tool leaves citation markers such as `[3]` unchanged. Read entry 3 rather than the third row: the list can have gaps.

- **Provider citations available:** entries follow the provider's citation order, including repeated URLs. A repeated entry points back to its first occurrence. Links found only in the answer follow the citations without taking a number already cited in the answer.
- **Numbered sources in the answer only:** when the answer cites by number and ends with a numbered Sources section, the tool retains each positive number used just once. Repeated or zero numbers are not used; additional links follow the largest retained number. Read the matching note before relying on a marker.
- **No usable numbering:** sources are numbered by position in the candidate list. If the answer has citation markers, a note warns that those numbers could not be matched. Do not treat a positional match as attribution.

When numbering can be recovered, `defaultUrls` limits the ordinary list, but a higher-numbered entry cited in the answer is still shown. The note identifies how many cited numbers have no matching entry. Without usable numbering, the list stops at `defaultUrls`.

## Evidence and Provenance

For each query, the synthesis model receives the successful extraction text that fits the input budget, not the search answer. Source Assessment lists all successful, nonempty extractions. The trim notice identifies sources shortened or omitted from the model input. A source ID such as `[S1]` must identify a source delivered to the model. A prose link must identify one of those pages or occur in the delivered text. Cross-links do not count as additional fetched pages. Fenced, indented and inline code examples remain code, not evidence declarations. The engine rejects model-generated numbered cache references and supplies the inventory itself.

An expansion merge receives the member summaries and a combined source list. Its reference check uses the members' full successful extractions, not just the passages in the summaries. Passing either check establishes reference consistency, not factual accuracy. To verify a merged claim, open the listed member's extraction, then the fetched page for its exact wording.

Manual `intelli_collate` labels its evidence as caller-supplied extractions; it does not claim the server fetched those pages. An extraction passed with `inferred: true` is treated as a guessed source: the synthesis model is told so, and the collation budget trims it before cited sources. Empty or duplicate source evidence is rejected. The optional `searchSummary` input remains accepted for compatibility but does not supply synthesis evidence. Per-source relevance and contribution ratings are no longer model-generated. Read exact cache paths from the inventory; `Not cached` means no full-page file was supplied.

## Inferred Assets

Search text can name a site or file without linking it, for example `install.sh`, `manage.py/runserver` or `docs.example.com/guide`. When such a reference ends in a delegated top-level domain (TLD), it is kept as an inferred reference: normalised to an `https://` URL, labelled inferred from text rather than a citation, and ranked after linked and cited URLs, so a guess cannot displace a citation from the `maxUrls` selection. The token becomes the host name, so `install.sh` fetches `https://install.sh`, and the fetch result records what that address served. Internationalised domain names are converted to their ASCII form, queries, fragments and numeric ports are kept, and a non-numeric port is rejected. `intelli_search` marks such sources `(inferred from text, not a citation)` with the original token. The label of a Markdown link to an absolute URL is not a reference: in `[the README.md](https://github.com/...)` only the link target is a source.

Every fetched URL, cited or inferred, passes one media gate. HTML and Markdown responses are cleaned as pages; plain-text and source-code media types, such as `text/plain`, `application/json` or `text/x-python`, are saved as text or code files. Binary responses, including PDF, are rejected. A saved inferred asset uses the normal numbered `sources/` file.

Research runs that reach extraction list every inferred reference in an `Inferred Assets` table in the result and in `report.md`; a `fetch-failed` result labels inferred URLs in its failed list. Each row shows the original token, the normalised URL, the fetch result (page, code file, text file, or nothing fetched with its reason) and the saved `sources/` path. A redirect or Markdown alternate records the final URL; a change of hostname other than a leading `www.` is shown as "redirected to a different host", which identifies a different hostname, not necessarily a different organisation. A code file is a media-type and file-extension classification, not proof of the source language. The same outcomes are in `details.inferredAssets`, with `url`, `outcome` (`page`, `code`, `text`, `unknown` or `nothing`) and, when known, `originalReference`, `alternateUrl`, `finalUrl`, `redirectedToDifferentHost`, `contentType`, `sourceFile` and `error`. A preserved run, which saved nothing, omits `sourceFile` and shows "Not saved in this attempt". The collation model receives inferred sources marked as guesses and is instructed not to give them citation-equivalent authority.

## Extraction Diagnostics

A completed research result can contain failed or incomplete sources. `details.pagesFailed` counts fetch failures; `details.extractionFailed` counts failures after a page was fetched. Inspect the **Failed Sources** list before relying on a report's coverage. A saved full-page link is provided only when that page was written to the cache.

The degraded outcomes differ in what they save:

- **`no-links`:** the search model answered, but no usable links remained after the configured search attempts. The result includes the search summary and an empty `cachePath`. No pages were fetched and no new report was written. When telemetry is enabled, the attempt can still produce `meta.json`, separately if an earlier report is preserved.
- **`fetch-failed`:** every fetch failed. The result returns the search summary and up to ten failed URLs with their fetch errors, and saves no report or pages.
- **`extraction-failed`:** pages were fetched but no extraction succeeded. Research saves every fetched page under `sources/` and a failure report, and `details.cachePath` names the folder. The result's **Failed Sources** list, repeated under `## Failed Sources` in `report.md`, names each saved page's path and why its extraction failed. A saved page can be read directly, or passed to `intelli_extract` as content, without fetching it again.
- **`collate-failed`:** synthesis failed after extraction. Research saves the extractions and pages with a report that names the failure and lists the saved extractions. If source validation rejected nonempty synthesis candidates, research also attempts to save them with their rejection reasons in `rejected-synthesis.json`. This is diagnostic text, not accepted evidence; the result names the file only when saved.

When a successful report for the same query already exists from the same UTC date, including one committed by a concurrent run, an `extraction-failed` or `collate-failed` run preserves that report instead: this run's pages and extractions are not saved, `details.cachePath` is empty, and `details.preservedCachePath` names the preserved report's folder. The preserved report keeps its own metadata; failed-attempt telemetry and any rejected-synthesis diagnostic go in a separate `attempts/attempt-*` folder beneath it. An `extraction-failed` result still lists up to ten failed pages with their reasons. Neither failure outcome is added to the cache index or runs the cache-suggest judge.

Nonempty output that stops at its output cap, shown by finish reason `length` or by a reported token count that reaches the cap, is kept with a truncation warning. `intelli_extract` returns `details.truncated`; research and manual collation mark affected sources in the Source Assessment inventory. A synthesis warning applies to the summary itself. Without either signal, the absence of a warning does not establish completeness, and `outcome: "completed"` does not guarantee complete source coverage.

Research sidecars, when enabled, record extraction-budget failures, possible truncation, available serving routes and cache-judge degradation. See [Telemetry Sidecar](ARCHITECTURE.md#telemetry-sidecar) for field definitions and absence semantics. Standalone extraction and collation do not write this sidecar.

## Truncated or Trimmed Results

A truncation warning means the model reached its output cap. If extraction or synthesis exhausted the cap, first read any saved page or extraction named in the result. It can contain the needed detail without another billed call. If another run is necessary, check `extractionMaxTokens` for extraction or `collationMaxTokens` for synthesis. Reasoning tokens also consume that budget. Raise the relevant cap within the model's limits or choose a model with a smaller reasoning requirement. Lowering reasoning effort is not a guaranteed remedy. If the native retry stopped at an unexpectedly low model limit, check the [native registry setting](PI-CONFIGURATION.md#model-output-limits). Increasing `llmTimeoutMs` addresses an expired timer, not an exhausted token budget.

A **Collation input trimmed** notice means the synthesis model received only part of the extraction text. The notice identifies the affected sources, the setting that limited them and the files containing the full extractions. Read those files for omitted detail; repeating research does not recover the omitted text. See [output-budget retries](ARCHITECTURE.md#output-budget-retry) and the [collation input budget](ARCHITECTURE.md#collation-input-budget) for the limits and retry policy.

## Cache Structure

Both packages write this format. The native extension resolves the cache against the active `Pi` workspace. The Model Context Protocol (MCP) server keeps it under the selected workspace: generic registration supplies the directory explicitly, while the Codex and DeepSeek Harness launchers use their working directory by default. See the [server filesystem boundaries](MCP.md#filesystem-and-privacy-boundaries) and [cache rotation and locking](ARCHITECTURE.md#cache-structure).

```text
.search/
├── 2026-04-19-d1-worker-api-3f7a2c/
│   ├── report.md               # Synthesis + authoritative source inventory
│   ├── query.txt               # Original search query
│   ├── meta.json               # Local-only telemetry sidecar (v0.11.0+)
│   ├── rejected-synthesis.json # Rejected synthesis, when saved; diagnostic only
│   ├── attempts/               # Failed repeats beside a preserved report
│   │   └── attempt-<id>/       # The attempt's meta.json and rejected synthesis
│   ├── extractions/            # Per-page LLM extractions (≈3-5K each)
│   │   ├── 01-developers-cloudflare-com.md
│   │   └── 02-developers-cloudflare-com.md
│   └── sources/                # Full page, code and text content
│       ├── 01-developers-cloudflare-com.md
│       ├── 02-developers-cloudflare-com.md
│       └── llms-full-developers-cloudflare-com.md
├── 2026-04-19-batch-d1-worker-api-9c1e04/  # Batch folder
│   ├── manifest.json           # Queries, outcomes and member folders
│   ├── batch-meta.json         # Batch telemetry record
│   └── report.md               # Merged report, after a successful merge
└── .index.json                 # Index of all cached searches
```

Each research run writes a cache entry named `<date>-<slug>-<hash>`. The `<hash>` is six hexadecimal characters from a Secure Hash Algorithm 1 (SHA-1) hash of the full query. It distinguishes queries sharing a readable stem and reduces collision risk; it does not guarantee unique names. Concurrent writers use short cache locks, and index updates are atomic. Cache readers do not take those locks: a multi-file refresh is not a whole-directory atomic snapshot.

### Supplementary Documentation

After successful synthesis, research takes one URL per distinct hostname among the successfully fetched pages and probes for [`llms-full.txt`](https://llmstxt.org), unless discovery is disabled. It checks the standard root path or a mapped site-specific path, such as a Cloudflare product directory or `/docs/llms-full.txt` for Next.js. A saved `sources/llms-full-*.md` is raw documentation for offline lookup, not a numbered source used to write the synthesis. An absent file does not establish that the site has no documentation: discovery can be disabled or a probe or download can fail. The switches are in [native settings](PI-CONFIGURATION.md#automatic-llms-fulltxt-discovery) and [MCP tuning](MCP.md#tuning).

### Refresh Behaviour

- A completed same-day refresh attempts to archive the previous report, extractions, numbered sources, telemetry sidecar and diagnostics (`rejected-synthesis.json` and `attempts/`) to a numbered sibling folder (`<slug>.1`, then `.2` and so on) before writing the new set. Rotation also attempts to update the archived report's cache references to that sibling. An unclosed code fence in an extraction-failure report's search summary can still leave saved-asset references pointing to the live folder.
- Archive failure is logged and the completed run can replace canonical files in place; interrupted rotation can leave a partial archive.
- Supplementary `llms-full-*` documentation downloads stay with the live folder and are not archived.
- A `no-links` or `fetch-failed` repeat preserves the earlier report, successful or failed, with its metadata, extractions, sources and any index entry. When telemetry is enabled, the failed attempt is recorded separately in `attempts/attempt-*/meta.json` beneath that cache folder.
- An `extraction-failed` or `collate-failed` repeat preserves a successful report in the same way, but archives and replaces an earlier `extraction-failed` or `collate-failed` report. A later run recognises a failure report only by its first line, the marker `<!-- intelli-search:extraction-failed -->` or `<!-- intelli-search:collate-failed -->`; the tool result omits the marker. Committing a failure report also removes any index entry for that folder, so the cache index lists only successful reports.
- To retain a report and its evidence, copy the whole run folder before repeating the query. A copy does not rewrite paths in `report.md`; open the named files under the copied `extractions/` and `sources/` directories, even if the original paths still open.

**Batch Folders.** Both modes keep each entry's ordinary cache folder and write a separate `<date>-batch-<slug>-<hash>/` folder. `manifest.json` lists the queries in order, their outcomes and their folder paths at completion. A merged `report.md` points to the same member folders, in its Per-Query Reports list and in its inventory, which names each query's extraction and source file for every page, one per query where queries share a page. `batch-meta.json` is written unless telemetry is disabled. Only a successful expansion merge writes `report.md` and indexes the batch. A repeated batch attempts to archive the earlier batch folder even if the new merge fails. `rejected-synthesis.json` is a diagnostic written only for nonempty merge candidates that failed validation, not for a transport failure with no candidate. It can accompany a report if a later candidate passed.

<a id="same-day-repeats-of-batch-members"></a>**Same-Day Repeats of Batch Members.** The batch manifest and merged report record member paths at the time of the merge. Repeating a member query on the same Coordinated Universal Time (UTC) date reuses its folder, whether the query runs alone or in a batch. After a completed repeat, a filename in the original inventory can open a newer page or no longer exist. When rotation succeeds, the earlier files move to a numbered sibling; the manifest does not follow them.

To retain the evidence, copy the batch folder **and its member folders** before repeating the query. Copying does not rewrite paths inside `manifest.json` or `report.md`. When checking an archived claim, open the matching member and filename in the retained copy, even if the original path still opens.

**Local Telemetry (`meta.json`):** Unless disabled, completed runs and the degraded exits recorded in `outcome` attempt a best-effort sidecar write. Cancellation and thrown failures do not all produce a sidecar. It records the full research query and per-stage outcomes: pages fetched and failed, fetch-variant winners (Defuddle versus Markdown), search retries, cache-suggest hits and latency. `stages.search.annotationsHarvested` counts recovered `url_citation` entries and can be `0` when none are recovered. Historical records or an unreached stage can omit it. It is not a subset of `linksReturned`: harvested citations are merged with prose links before the `maxUrls` clamp, so a run can harvest twenty and report ten links. The sidecar adds no network transmission or credential/account-identifier fields, but the query and metadata can contain personal or confidential information. Ordinary research requests still go to configured external services. The bundled [`scripts/analyze-sessions.sh`](../scripts/README.md) can aggregate these sidecars to report per-stage success rates.

In a batch, entries add `batch.id`, `batch.mode`, `batch.size` and `batch.position`. Their `stages.fetch.urls` list records browsing history (successfully fetched URLs). `batch-meta.json` records the batch duration, concurrency limits, entry outcomes and, in expansion mode, merge size, duration and outcome. For the fields and their units see [Telemetry Sidecar](ARCHITECTURE.md#telemetry-sidecar).

To suppress both telemetry files in the native extension, set `disableTelemetry: true` inside the `pi-intelli-search` namespace in [Settings](PI-CONFIGURATION.md#settings).
To suppress both telemetry files in the MCP server, set `"disableTelemetry": true` inside the configuration's [`tuning` object](MCP.md#tuning).
