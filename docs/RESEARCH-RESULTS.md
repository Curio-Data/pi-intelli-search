# Reading a Research Report

Start with the result for this attempt. If it names a new `report.md`, open it: it can contain either a synthesis or an explanation of where research stopped. If the result says an earlier report was preserved, that report and its sources belong to the earlier run. If no pages could be opened, the search answer is a lead, not evidence from those pages.

## Evidence and Provenance

Consider the [usage guide's question about writing to the same key](USAGE.md). Suppose the report says a write limit applies **per key** and cites `[S1]`. Find `S1` in **Source assessment**. Read the file in the **Extraction** column for the details selected for this question. Then check **Full page** for the wording and conditions in the page text the tool saved. This is the representation selected during fetching, not necessarily everything visible on the live site. If the passage gives only an account-wide limit, it does not support a per-key claim, even though `[S1]` identifies the cited page.

For a single research question, the synthesis model reads the successful extractions that fit its input budget, not the initial search answer. The inventory lists every successful, nonempty extraction, even one left out of synthesis. Check the [trim notice](#truncated-or-trimmed-results) for the sources shortened or omitted and how much text was sent. A source identifier in the synthesis must refer to a page whose extraction reached the model. A prose link can instead come from within that extraction: it does not establish that the linked page was fetched. The engine supplies the inventory and file paths; the [reference checks](ARCHITECTURE.md#collation-evidence) do not establish that a passage supports a claim.

In a merged report, the **Queries** column lists the questions that contributed an extraction for that page. Match their numbers to **Per-Query Reports**. Two questions about the same page can have different extractions; the row alone does not say which one supports the claim. The merge model reads member summaries and a combined source list, not the extractions themselves. Its references are checked against the full successful member extractions, including text omitted from the member models' inputs. Check the listed extractions and the saved page: a reference can pass even if the supporting passage was not in the summary the merge model read.

A report made from [supplied extractions](MCP.md#manual-extraction-and-collation) labels them as caller-supplied. Its inventory does not imply the server fetched those pages. In the **Full page** column, `Not cached` means no corresponding page was supplied. Failed items can still be listed to account for missing evidence. If the caller marks an extraction `inferred: true`, the synthesis model is told the address was guessed. If the combined input is too large, guessed sources are trimmed before cited ones. The optional `searchSummary` is not synthesis evidence.

<a id="extraction-diagnostics"></a>
## Failed Sources and Missing Reports

A completed research result can still list **Failed Sources**. Check that list before drawing a conclusion that depends on coverage. `details.pagesFailed` counts pages this attempt could not fetch; `details.extractionFailed` counts pages it fetched but could not extract. If the list gives a saved page path, open it: the passage may still answer the question. For a page that did yield an extraction but appears incomplete, see [Truncated or Trimmed Results](#truncated-or-trimmed-results).

If research stopped without a synthesis, the outcome determines what can be recovered:

| Outcome | What to Read |
|---|---|
| `no-links` | The search model answered, but no usable links remained after the configured attempts. The result contains the search answer; `details.cachePath` is empty. No pages were fetched and there is no new report. |
| `fetch-failed` | Every fetch failed. The result gives the search answer and up to ten failed addresses with their errors. No report or pages were saved by this attempt. |
| `extraction-failed` | No fetched page yielded an extraction. If `details.cachePath` names a folder, the result and the saved report both list **Failed Sources**, with the reason and the path for each saved page. Read the saved page first. Passing it to `intelli_extract` avoids another fetch but makes another model call. |
| `collate-failed` | Extractions succeeded but synthesis failed. If a new report was saved, open the extractions it lists before repeating the search. If the result names `rejected-synthesis.json`, it contains rejected text and the reasons for rejection, not an accepted answer. |

For `no-links` and `fetch-failed`, an empty report path does not rule out an attempt record. If telemetry is enabled and the write succeeds, look for `meta.json` in the run folder, or under `attempts/attempt-*` if an earlier report was preserved.

For `extraction-failed` and `collate-failed`, `details.preservedCachePath` instead of a new `details.cachePath` means this attempt saved **no pages or extractions**. It did not replace a successful report for the same query and Coordinated Universal Time (UTC) date, or could not establish that the earlier report was safe to replace. This protection also applies if another run wrote the report concurrently. An `extraction-failed` result still gives reasons for up to ten failures from this attempt. Look under `attempts/attempt-*` for any separate attempt record or rejected synthesis, not in the preserved report's `meta.json`.

## Truncated or Trimmed Results

When a limit is reached, the file to check depends on which text was shortened.

- **Page text before extraction.** `extractMaxChars` limits how much of each fetched page the extraction model reads. If the relevant passage is later in a long page, the extraction can finish normally without mentioning it. Open the saved **Full page**: this limit does not shorten that file. Increasing the model's output allowance would not make it read further into the page.
- **Extraction or summary at the output limit.** A `length` finish reason or a reported token count at the cap warns that the model may have stopped before finishing. A warning on a **Source assessment** row applies to an extraction. In a merged row, check the member reports to see which extraction reached the limit. A synthesis warning applies to the summary itself. When standalone `intelli_extract` retains text at the limit, it sets `details.truncated`. An extraction with no warning can still miss a relevant passage. Read the saved page for an incomplete extraction, or the extractions for an incomplete summary, before paying for another call.
- **Extraction text before synthesis.** A **Collation input trimmed** notice lists the extractions shortened or left out, which limit applied and where to read the full extractions. Read those files for the omitted detail. Repeating collation with the same inputs and limits does not give the synthesis model any more text.

If another run is necessary because the *output* was cut short, check `extractionMaxTokens` for a page extraction or `collationMaxTokens` for a synthesis. On models that count reasoning against the output allowance, fewer tokens remain for visible text. Raise the relevant cap within the model's limits or choose a model with a smaller reasoning requirement. Lowering reasoning effort is not a guaranteed remedy. If a native retry stopped at an unexpectedly low limit, check the [native registry setting](PI-CONFIGURATION.md#model-output-limits). Increasing `llmTimeoutMs` addresses an expired timer, not a token limit. See [output-limit retries](ARCHITECTURE.md#output-budget-retry) and the [collation input budget](ARCHITECTURE.md#collation-input-budget) for the two policies.

## Inferred Assets

An address marked `(inferred from text, not a citation)` was guessed from the search answer. For example, `install.sh` could name a file. Because `.sh` is also a top-level domain, the engine can try `https://install.sh` if the page budget permits. Explicit links and citations take priority. A successful fetch shows what the guessed address served, not that it was the source intended by the search model.

Before using the file, find its row under **Inferred Assets**. Compare the original token with the address attempted and the final address, if given. A change of hostname alone does not establish that the content came from a different organisation. A file classified as code is identified by its media type or extension, not by an independent check of its language.

A row links to `sources/` only if this run saved the file. If nothing was fetched, read the reason in the row or follow its reference to **Failed Sources**. `Not saved in this attempt` means the address returned content but there is no saved file from this run. The same information is available in `details.inferredAssets`. When all fetches fail, look for inferred addresses in the failed list instead.

## Numbered Search Sources

A quick `intelli_search` lookup returns an answer and a Sources list, not a cached research report. The tool leaves citation markers such as `[3]` unchanged. Read entry 3 in the original tool text rather than the third row: the list can have gaps. A Markdown viewer can renumber a list when it displays it. If the original numbers are unavailable or the result warns they could not be matched, do not attribute a claim by position.

- **Provider citations available:** entries follow the provider's citation order, including repeated addresses. A repeated entry points back to its first displayed occurrence. Links found only in the answer follow the citations without taking a number already cited in the answer.
- **Numbered sources in the answer only:** when the answer cites by number and ends with a numbered Sources section, the tool retains unambiguous positive numbers from that section. Repeated or zero numbers are not used; additional links follow the largest retained number. Read the matching note before relying on a marker.
- **No usable numbering:** sources are numbered by position in the candidate list. If the answer has citation markers, a note warns that those numbers could not be matched. Do not treat a positional match as attribution.

When numbering can be recovered, `defaultUrls` limits the ordinary list, but a higher-numbered entry cited in the answer is still shown. If the tool detects cited numbers without a match, a note gives the count. Without usable numbering, the list stops at `defaultUrls`.

## Keeping the Evidence

To retain a single report and the evidence behind it, copy the **whole run folder before repeating the query**, while no refresh is writing to it. Store the copy where its query, source text and diagnostics are permitted. Within one cache, both research and manual `intelli_collate` use the query and UTC date to select the folder. Collating supplied extractions with the same query can therefore replace a research report without fetching a single page. Copying does not rewrite paths inside `report.md`: open the named files under the copy's `extractions/` and `sources/`, even if the original paths still open.

### Same-Day Repeats of Batch Members

For a batch, copy **both the batch folder and the member folders** listed in `manifest.json`. The batch folder holds the record of which queries ran and, for a saved merge, the combined report. The member folders hold the evidence. Repeating one member query on the same UTC date, alone or in another batch, can make an old link open a newer page or no page at all. Manual collation with that query can also change the member folder. Neither rotation nor copying updates the paths in `manifest.json`. If a member has already been refreshed, establish which archived run matches the batch before using its files. A member's `preservedCachePath` points to evidence from an earlier run, not from this batch attempt. When checking a retained claim, open the matching member and filename in the copy.

## Cache Structure

The native extension resolves the cache against the active `Pi` workspace. The Model Context Protocol (MCP) server keeps it under the selected workspace: generic registration supplies the directory explicitly, while the [_Codex_](MCP.md#codex) and [_DeepSeek Harness_](DSH.md) launchers use their working directory by default. See the [server filesystem boundaries](MCP.md#filesystem-and-privacy-boundaries). The following example shows the default `.search/` directory; use the paths in the result for an actual run.

```text
.search/
├── 2026-04-19-d1-worker-api-3f7a2c/
│   ├── report.md               # Synthesis or failure report
│   ├── query.txt               # Original search query
│   ├── meta.json               # Local telemetry, when enabled and saved
│   ├── rejected-synthesis.json # Rejected text and reasons, when saved
│   ├── attempts/               # Failed repeats beside a preserved report
│   │   └── attempt-<id>/       # Separate diagnostics for this attempt
│   ├── extractions/            # Successful, nonempty extractions
│   │   ├── 01-developers-cloudflare-com.md
│   │   └── 02-developers-cloudflare-com.md
│   └── sources/                # Saved page text and supplementary files
│       ├── 01-developers-cloudflare-com.md
│       ├── 02-developers-cloudflare-com.md
│       └── llms-full-developers-cloudflare-com.md
├── 2026-04-19-batch-d1-worker-api-9c1e04/
│   ├── manifest.json           # Queries, outcomes and member folders
│   ├── batch-meta.json         # Batch telemetry, when enabled and saved
│   └── report.md               # Merged report, when saved
└── .index.json                 # Index of successful reports
```

A single-query folder name starts with the date and ends with six hexadecimal characters from a Secure Hash Algorithm 1 (SHA-1) hash of the full query. A batch uses its first question for the readable part of the name but hashes the batch mode and all the questions in order. The hash reduces collision risk; it does not guarantee unique names. Concurrent writers use short cache locks, and index updates are atomic. Readers do not take those locks, so a reader opening several files during a refresh can see files from different runs. See [cache rotation and locking](ARCHITECTURE.md#cache-structure).

### Supplementary Documentation

After successful synthesis, research probes one address per distinct hostname among the successfully fetched pages for [`llms-full.txt`](https://llmstxt.org), unless discovery is disabled. It checks the standard root path or a mapped site-specific path, such as a [_Cloudflare_](https://developers.cloudflare.com) product directory or `/docs/llms-full.txt` for [_Next.js_](https://nextjs.org). A saved `sources/llms-full-*.md` is raw documentation for offline lookup, not a numbered source used to write the synthesis. An absent file does not establish that the site has no documentation: discovery can be disabled or a probe or download can fail. The switches are in [native settings](PI-CONFIGURATION.md#automatic-llms-fulltxt-discovery) and [MCP tuning](MCP.md#tuning).

### Refresh Behaviour

- A completed same-day repeat attempts to move the previous report, extractions, numbered sources, telemetry and diagnostics to a numbered sibling folder (`.1`, then `.2` and so on). Rotation also attempts to update paths in the archived report. An unclosed code fence in an extraction-failure report's search answer can leave saved-page references pointing to the live folder.
- Archive failure is logged and the completed run can replace canonical files in place; interrupted rotation can leave a partial archive. Supplementary `llms-full-*` files stay with the live folder even when rotation succeeds.
- A `no-links` or `fetch-failed` repeat preserves the earlier report, successful or failed, with its files and any index entry. If telemetry is enabled, the engine attempts to save this attempt's `meta.json` separately under `attempts/attempt-*`.
- An `extraction-failed` or `collate-failed` repeat preserves a successful report but archives and replaces a recognised failure report. The first line of the saved report marks that failure (`<!-- intelli-search:extraction-failed -->` or `<!-- intelli-search:collate-failed -->`); the tool result omits the marker. Saving a failure report removes any index entry for that folder. Neither failure runs the check for related cached searches.

### Batch Folders

Both batch modes try to save a `manifest.json` listing the questions in order, their outcomes and the member paths available at completion. The result names the batch folder only if that manifest was saved. Without it, the tool can still return per-query results.

A completed batch result can mean just one member succeeded. Check each outcome before relying on the batch for coverage. Only a successful expansion merge can produce an indexed, combined `report.md`. Check that the result names the saved report (`details.batch.merge.reportPath` where exposed): receiving a synthesis in the host does not establish that the file was saved. Repeating a batch attempts to archive its earlier batch folder even if the new merge fails. A `rejected-synthesis.json` records nonempty merge candidates rejected by reference checks, not transport failures with no candidate. It can sit alongside an accepted report if a later candidate passed.

### Local Telemetry

`meta.json` records the full research query and per-stage outcomes, including pages fetched and failed, search retries, possible extraction truncation and time spent. The query and metadata can contain personal or confidential information. The file is local: writing it adds no network transmission or credential fields. Ordinary research requests still go to the configured external services. Telemetry writes are best effort; cancellation and thrown failures do not always leave a record. Standalone extraction and collation do not write research telemetry.

In a batch, each member record identifies its batch and position. Its `stages.fetch.urls` lists the addresses successfully fetched and is a record of browsing history. `batch-meta.json` records batch duration, concurrency limits, member outcomes and, in expansion mode, merge size, duration and outcome. For field definitions, units and the distinction between an absent field and a zero count, see [Telemetry Sidecar](ARCHITECTURE.md#telemetry-sidecar). The bundled [`scripts/analyze-sessions.sh`](../scripts/README.md#analyze-sessionssh) aggregates the records.

To suppress both telemetry files, set `disableTelemetry` to `true` in the native extension's [`pi-intelli-search` settings](PI-CONFIGURATION.md#settings) or the MCP server's [`tuning` object](MCP.md#tuning). This stops new telemetry writes; it does not remove existing records or prevent reports and sources from being saved.
