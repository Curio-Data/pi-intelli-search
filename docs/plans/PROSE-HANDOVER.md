# Documentation Discussion Handover

## Resume Here

The one-document discussion recorded at `c2d7482` is complete. Subsequent commits revised Results (`caefadf`), DeepSeek Harness (`1ac1d02` and `5c7f65f`), MCP (`894fcdd`) and the shared tuning reference (`224a612`). The owner then requested an independent review of the entire `docs/` tree at `5c7f65f`. This note preserves the editorial decisions, not an outstanding instruction to choose another page. If the owner asks whether a page meets the standard, give an assessment and a concrete example. Edit only when the owner asks for an edit; a request for discussion is not a request for another whole-directory rewrite.

Read the named file in full as its intended reader. Use the [reader-first review brief](READER-FIRST-REVIEW.md) and the local declaration in [`AGENTS.md`](../../AGENTS.md#local-declaration). Identify the reader, what they came to do or judge, and the evidence against which the page should be checked. Put the conclusion and its limits together. A test pass or a previous reviewer’s sign-off does not settle whether the writing serves that reader.

## Decisions to Carry Forward

- **Human usage is conversation.** The owner’s wording is **“intelli research”**, as a person would say it. The [usage guide](../USAGE.md) starts with “intelli research how often I can write to the same key in Cloudflare Workers KV”. Keep the question short. Explain how to judge the answer *after* the prompt, not as instructions in the reader’s mouth. These are requests to a coding agent, not a command syntax or a guarantee of tool selection. Exact identifiers, arguments and response fields belong in agent or developer material. The [manual extraction and collation example](../MCP.md#manual-extraction-and-collation) is covered by `test/core-operations.test.ts`, which reads the arguments from `docs/MCP.md` and checks the shared schemas and result using a simulated model. It does not test live tool selection.
- **Architecture explains decisions.** Describe what the engine does, why and with what consequence before giving function names or limits. The [output-limit retry example](../ARCHITECTURE.md#output-budget-retry) distinguishes recovering an empty page extraction from retrying a partial final report.
- **Evidence belongs beside the claim.** The [benchmark guide](../BENCHMARKS.md) starts with the Svelte task and why M3 was selected. Preserve the historical table rows; equal rounded character counts do not prove identical pages or explain latency. The [compatibility guide](../COMPATIBILITY.md) begins with a host/package lookup, distinguishes local from published installation, then gives the dated records. A Codex enabled listing was not a connection test.
- **Preserve the approved README directory.** One linked topic title per entry, with a short paragraph underneath and a separate Full changelog link. The root README owns the generated package views. Some installation walkthroughs deliberately name the exact tool whose invocation the operator must verify; do not silently rewrite those or assume the owner has selected them for review.

## Checkout and Boundaries

Use the existing `pi-intelli-search` checkout. Run `git status -sb` and `git log -3 --oneline` before acting. Commit `fda9d0d` revised the eleven public guides sequentially; `12f4f26` reorganised Compatibility and was pushed to `origin/main`. The usage-guide change and this note were handed over locally in `c2d7482` and subsequently pushed. The release handover and the old README plans describe earlier tasks, not the next document to edit.

Work from local code, tests and dated records. Do not start a live benchmark, spend provider quota, change a package version, publish, push or remove scratch as part of resuming the conversation. The runtime and package manifests did not change in the usage-guide pass. The dependency audit recorded during the usage-guide pass reported two high and three critical findings in the existing tree; these were not prose findings.

**Starter prompt:** “Read `docs/plans/PROSE-HANDOVER.md`. I’d like to discuss `docs/<name>.md` next. Who is the reader, what should they be able to do after reading it, and does the page deliver that?”
