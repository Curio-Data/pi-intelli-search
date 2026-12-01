# Using the Research Tools

Ask the coding agent in chat. Search and research use the configured provider account and can incur charges. For example:

> intelli research how often I can write to the same key in Cloudflare Workers KV

Once the research tools are installed, the agent can choose and call them from a request like this. For this question, a useful answer gives the limit **per key**, says what happens when writes exceed it and points to the source. A limit for the whole account would answer a different question.

## Tools

Use **intelli search** for a fact that one source can settle, such as a release date. It returns an answer and a source list. Use **intelli research** when the answer depends on reading pages, comparing sources or checking conditions that a short answer leaves out. Research adds model calls for extraction and synthesis when it reaches those stages. For a single question, the saved report sits alongside the page text the tools collected. A merged report links back to the individual reports and their saved pages.

<a id="quick-start"></a>
## Usage Examples

### Quick Search

> intelli search when TypeScript 5.8 was released

For a release date, the project's announcement is a better source than the publication date on a tutorial. Open the cited source to check which event the date refers to. If a citation has no matching source, don't guess from its position in the list. See [Numbered Search Sources](RESEARCH-RESULTS.md#numbered-search-sources).

### Deep Research

> intelli research how to migrate a reactive statement from Svelte 4 to Svelte 5. Show me a before-and-after example.

Asking for an example tells the agent which detail matters: a list of new features won't show how to change the code. Check the example against the linked documentation before using it.

### Targeted Research With Domain Guidance

> check the write limit against Cloudflare’s own docs

This is a follow-up to the opening question. Naming a site steers the search towards it; it does not prevent the tool from fetching other sites. Check that the source for the limit is Cloudflare's documentation. If the answer is unclear, open the saved passage before asking for another search.

### Comparing Options

> intelli research Tailwind CSS and Vanilla Extract. How do they compare on bundle size?

Look for measurements made on comparable applications. If one source reports a measured size and another only describes a library as small, the research has found a gap, not a numerical comparison.

### Planned Research Questions

> intelli research how SQLite readers get a snapshot and how long reads affect checkpoints. Give me one explanation.

One search may cover both questions. If the agent runs them as a batch, it can combine the findings into one report. For unrelated questions, ask for separate answers instead:

> intelli research SQLite backups and Python path handling. Keep the two notes separate.

In a batch, the page budget applies to each question, not the whole batch. Check which questions completed: a merged answer can omit a failed one. If there is no merge, read the individual results. If the combined report needs to be kept, check that the result names a saved report path. Ask a question that depends on a finding *after* reading the finding. For evidence that must survive a repeat, see [Same-Day Repeats of Batch Members](RESEARCH-RESULTS.md#same-day-repeats-of-batch-members).

<a id="manual-extraction-and-collation"></a>
### Working With Pages Already at Hand

Use only material permitted for the configured model provider. Comparing supplied pages needs no new web search, but the tools still send text to a model and can save the extractions and report in the project.

> Here are the two reference guides. What does each one say about how long to wait before retrying?

The answer describes the copies supplied, not necessarily the versions published online. For software that calls the tools directly, see the [worked extraction and collation example](MCP.md#manual-extraction-and-collation).

## Checking the Answer

Start with the result for this attempt. If it names a new report, check whether it contains a synthesis or records a failure. Follow a source reference to the saved passage, and check notices about failed sources or omitted text before relying on coverage.

If no pages could be opened, the search answer is a lead, not evidence from those pages. If the result names an earlier report, its evidence belongs to that earlier run. Read what this attempt saved before paying for another. [Reading a Research Report](RESEARCH-RESULTS.md) explains the notices and which files to keep.
