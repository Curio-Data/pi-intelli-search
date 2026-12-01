<!-- Generated from the repository README.md by scripts/generate-package-readmes.mjs. Edit the root README.md, then run npm run generate:readmes and npm run generate:plugins. -->

# Intelli Search for DeepSeek Harness

[![npm version](https://img.shields.io/npm/v/@curio-data/dsh-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/dsh-intelli-search)
[![npm downloads](https://img.shields.io/npm/dt/@curio-data/dsh-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/dsh-intelli-search)
[![license](https://img.shields.io/badge/license-Apache--2.0-green)](https://github.com/Curio-Data/pi-intelli-search/blob/main/LICENSE)
![tests](https://img.shields.io/badge/test%3Aall-1252%20passing-brightgreen)

`intelli-search` gives a coding agent a cited answer for a quick lookup, or a multi-page research report with its sources saved in the project for inspection.

<p align="center">
  <img src="https://raw.githubusercontent.com/Curio-Data/pi-intelli-search/main/docs/images/01.png" alt="PI-Intelli Search: a five-stage research pipeline diagram arranged in a clockwise cycle. The five labelled stages, each enclosed in a laurel-wreath medallion, are Search (top, depicted as a magnifying glass over an open book), Fetch (right, a hand retrieving a document from shelves), Extract (bottom-right, a distillation apparatus), Collate (bottom-left, stacked books and filing boxes), and Cache &amp; Suggest (left, a treasure chest with an envelope). Copper-coloured arrows connect the stages in sequence. The background is decorated with pen-and-ink botanical and scholarly motifs including quill pens, ink bottles, scrolls, globes, hourglasses, and open books." width="800" />
</p>

<a id="what-it-adds-over-other-extensions"></a>
## Features

- **Choose the depth.** Get a cited answer with `intelli_search`, or use `intelli_research` to read several pages and compare what they say.
- **Keep raw pages out of the conversation.** The engine compares HTML and Markdown versions, extracts passages relevant to the question and synthesises the findings. Give it a focus such as “keep the limits and error messages” to retain the technical detail that matters.
- **Check the evidence.** A research report links its source references to saved extractions and fetched pages. It identifies failed sources and distinguishes guessed addresses from citations. A matching reference makes a claim inspectable; it does not establish that the claim is true.
- **Ask several planned questions together.** One research call can return a separate answer per question or combine related questions into one report. The [native batch benchmark](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/BENCHMARKS.md#batch-research-on-the-native-host) compares a batch with five separate calls.
- **Revisit earlier work.** Open a report or its saved sources in the project's `.search/` directory. After fresh research, the agent can also see suggestions for related cached reports.

For example, ask: **“Use `intelli_research` to check the write limits for Cloudflare Workers KV against the official documentation. Keep the thresholds and error messages.”** The agent receives a synthesis; the fetched pages remain available for checking the wording of a particular limit.
## Contents

<!-- TOC:START -->

- [Features](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/plugins/dsh/README.md#features)
- [Quick Start](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/plugins/dsh/README.md#quick-start)
  - [DeepSeek Harness](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/plugins/dsh/README.md#deepseek-harness)
- [Documentation](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/plugins/dsh/README.md#documentation)
- [Downloads](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/plugins/dsh/README.md#downloads)
- [Sponsor](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/plugins/dsh/README.md#sponsor)
- [Licence](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/plugins/dsh/README.md#licence)

<!-- TOC:END -->
<a id="use-with-other-hosts"></a>
<a id="install"></a>
## Quick Start

<a id="cost"></a>
The default models use one [_OpenRouter_](https://openrouter.ai/keys) key with credit. The first lookup bills that account, separately from any host subscription. Research adds extraction and synthesis calls; a batch has a page budget **per question**. Search, extraction and synthesis models can be selected independently. See the [cost estimate](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/docs/ARCHITECTURE.md#cost-estimate) before changing models or increasing the page count.
### DeepSeek Harness

The [_DeepSeek Harness_](https://github.com/deepseek-ai/deepseek-harness) profile bundle installs the research skill and starts the standalone server. Use `dsh` in the range `>=0.2.2-rc.1 <0.3.0`, Node.js 24.9 or later, and `node`, `npx` and `pnpm` on `PATH`. The first start downloads the server. See [verified hosts and platforms](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPATIBILITY.md#deepseek-harness-evidence-and-limits).

From the project directory, install into the profile the harness will start. This Bash example uses `web`; replace it with the profile in use. Enter the key at the hidden prompt to supply it for this session:

```bash
(
  set +x
  profile=web
  dsh plugin --profile "$profile" add @curio-data/dsh-intelli-search || exit 1
  IFS= read -r -s -p 'OpenRouter API key: ' OPENROUTER_API_KEY || exit 1
  printf '\n'
  export OPENROUTER_API_KEY
  dsh --profile "$profile"
)
```

<a id="bundle-credentials"></a><a id="bundle-configuration"></a><a id="verify-the-bundle"></a>
Ask: “Use `mcp__intelli__intelli_search` to find the current TypeScript release and cite the official source.” A completed call with sources verifies search through the bridge. For a persistent credential, use the [credential-file setup](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/docs/DSH.md#credentials). The [profile guide](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/docs/DSH.md) also covers configuration checks, restart, upgrade and removal.
<a id="requirements"></a><a id="installation"></a><a id="credentials"></a><a id="workspace-and-cache"></a><a id="tools-and-timeouts"></a><a id="verification"></a><a id="removal"></a><a id="evidence-and-limits"></a>
This bundle launches `@curio-data/mcp-intelli-search@0.25.2`. See the [operator guide](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/docs/DSH.md) for detailed setup and the [compatibility record](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPATIBILITY.md#deepseek-harness-evidence-and-limits) for separate installation and inference checks.
<a id="pipeline"></a><a id="cache-structure"></a><a id="compatibility"></a><a id="development"></a>
## Documentation

<a id="tools"></a><a id="usage-examples"></a><a id="planned-research-questions"></a><a id="same-day-repeats-of-batch-members"></a>

- [Use the tools](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/docs/USAGE.md): focused prompts, source selection, manual calls and batch examples.
- [Inspect a saved report](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/docs/RESEARCH-RESULTS.md): source references, missing or truncated evidence, cached files and [same-day repeats of batch members](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/docs/RESEARCH-RESULTS.md#same-day-repeats-of-batch-members). The cache can contain sensitive queries and page content.
- [Understand the engine](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/docs/ARCHITECTURE.md): pipeline, model budgets, telemetry and estimated cost. See also the [component and licence inventory](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPONENTS.md).
- [Check compatibility](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPATIBILITY.md), [compare search extensions](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPARISON.md) or [read the changelog](https://github.com/Curio-Data/pi-intelli-search/blob/main/CHANGELOG.md).
- Operate a DeepSeek Harness profile: [installation](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/docs/DSH.md#installation), [credentials](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/docs/DSH.md#credentials) and [verification](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.25.2/docs/DSH.md#verification).
## Downloads

Weekly package downloads, not distinct users or installations. Installing the DeepSeek Harness bundle can download both the bundle and the server. See the [chart methodology](https://github.com/Curio-Data/pi-intelli-search/blob/main/scripts/README.md#plot-downloadsmts).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Curio-Data/pi-intelli-search/main/docs/images/downloads-dark.svg">
    <img alt="Stacked weekly npm downloads for the native Pi extension, MCP server and DeepSeek Harness bundle" src="https://raw.githubusercontent.com/Curio-Data/pi-intelli-search/main/docs/images/downloads-light.svg" width="800" />
  </picture>
</p>

## Sponsor

<img src="https://raw.githubusercontent.com/Curio-Data/pi-intelli-search/main/docs/images/sponsor.png" alt="Banner image for &quot;Curio Data Pro.&quot; A cartoon robot detective in a deerstalker hat and brown cape peers through binoculars on the left, beside a bordered logo reading &quot;CURIO DATA PRO&quot; in dark red serif type. The background is a stylised steampunk harbour scene featuring a docked submarine, a steam locomotive pulling into a quayside station, gas street lamps, industrial cranes, and brick warehouses under a hazy sky." width="800" />

**[Curio Data Pro Ltd](https://blog.curiodata.pro/)** sponsors this project. _Curio Data Pro_ is a data consultancy serving _Rail_, _Naval Design_, _Aviation_, and _Offshore Energy_, combining 20+ years of _Chartered Engineer_ experience with _Data Science_ and _DevOps_ capabilities.

[Blog](https://blog.curiodata.pro/) | [LinkedIn](https://www.linkedin.com/company/curio-data-pro-ltd/)

<a id="license"></a>
## Licence

Copyright 2026 Ashraf Miah, Curio Data Pro Ltd.

Licensed under the [Apache License, Version 2.0](https://github.com/Curio-Data/pi-intelli-search/blob/main/LICENSE).

The bundle contains no third-party code, so it carries no `NOTICE`. Its [LICENSE](https://github.com/Curio-Data/pi-intelli-search/blob/main/plugins/dsh/LICENSE) is included in the package. The MCP server it launches is a separate package with its own [LICENSE](https://github.com/Curio-Data/pi-intelli-search/blob/main/LICENSE) and a [NOTICE](https://github.com/Curio-Data/pi-intelli-search/blob/main/NOTICE) for the third-party software it includes or uses.
