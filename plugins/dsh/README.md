<!-- Generated from the repository README.md by scripts/generate-package-readmes.mjs. Edit the root README.md, then run npm run generate:readmes and npm run generate:plugins. -->

# Intelli Search for DeepSeek Harness

The [profile guide](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/DSH.md) and [credential instructions](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/DSH.md#credentials) are pinned to the matching MCP release, `mcp-v0.26.0`. These links become available when that tag exists. For an earlier installed bundle, use the setup guide for its own version.

[![npm version](https://img.shields.io/npm/v/@curio-data/dsh-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/dsh-intelli-search)
[![npm downloads](https://img.shields.io/npm/dt/@curio-data/dsh-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/dsh-intelli-search)
[![license](https://img.shields.io/badge/license-Apache--2.0-green)](https://github.com/Curio-Data/pi-intelli-search/blob/main/LICENSE)
![tests](https://img.shields.io/badge/test%3Aall-1275%20passing-brightgreen)

`intelli-search` lets a coding agent look up a fact or compare evidence from several web pages. A quick search returns an answer and a source list. A completed research run also saves a report, the collected page text and the successful extractions as separate files under `.search/` by default.

<p align="center">
  <img src="https://raw.githubusercontent.com/Curio-Data/pi-intelli-search/main/docs/images/01.png" alt="Research in five stages: search, fetch pages, extract relevant text, collate the findings, then suggest related cached reports." width="800" />
</p>

<a id="what-it-adds-over-other-extensions"></a>
## Features

- **Tool choice.** Use `intelli_search` for a fact such as a release date. Use `intelli_research` when the answer depends on what the pages themselves say.
- **Focused extraction.** The engine compares available HTML and Markdown versions and extracts the material relevant to the question. The agent receives the synthesis without loading each page into the conversation.
- **Check the evidence.** A research report links its source references to saved extractions and fetched pages. It identifies failed sources and distinguishes guessed addresses from citations. A matching reference makes a claim inspectable; it does not establish that the claim is true.
- **Ask several planned questions together.** A batch can return separate answers or request a merged report for related questions. If the next question depends on a finding, ask it after the first result. The [native batch benchmark](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/BENCHMARKS.md#batch-research-on-the-native-host) compares a batch with five separate calls.
- **Revisit earlier work.** Open the report path returned by the tool to revisit its evidence. After fresh research, the agent can also see suggestions for related cached reports.

For example, ask: **“Use `intelli_research` to check the write limits for Cloudflare Workers KV against the official documentation. Keep the thresholds and error messages.”** To check the exact wording of a limit, follow its source reference from the report to the saved page.
## Contents

<!-- TOC:START -->

- [Features](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/plugins/dsh/README.md#features)
- [Quick Start](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/plugins/dsh/README.md#quick-start)
  - [DeepSeek Harness](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/plugins/dsh/README.md#deepseek-harness)
- [Documentation](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/plugins/dsh/README.md#documentation)
  - [Tools and Results](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/plugins/dsh/README.md#tools-and-results)
  - [Installation and Configuration](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/plugins/dsh/README.md#installation-and-configuration)
  - [Technical Reference](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/plugins/dsh/README.md#technical-reference)
- [Downloads](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/plugins/dsh/README.md#downloads)
- [Sponsor](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/plugins/dsh/README.md#sponsor)
- [Licence](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/plugins/dsh/README.md#licence)

<!-- TOC:END -->
<a id="use-with-other-hosts"></a>
<a id="install"></a>
## Quick Start

<a id="cost"></a>
The default models use one [_OpenRouter_](https://openrouter.ai/keys) key with credit. The first lookup bills that account, separately from any host subscription. Research adds extraction and synthesis calls; a batch has a page budget **per question**. Search, extraction and synthesis models can be selected independently. See the [cost estimate](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/ARCHITECTURE.md#cost-estimate) before changing models or increasing the page count.
### DeepSeek Harness

The [_DeepSeek Harness_](https://github.com/deepseek-ai/deepseek-harness) profile bundle installs the research skill and starts the standalone server. Use `dsh` in the range `>=0.2.2-rc.1 <0.3.0`, Node.js 24.9 or later, and `node`, `npx` and `pnpm` on `PATH`. The first start downloads the server. See [verified hosts and platforms](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPATIBILITY.md#deepseek-harness-evidence-and-limits).

From the project directory, install the current published bundle into the profile the harness will start. This Bash example uses `web`; replace it with the profile in use. Enter the key at the hidden prompt to supply it for this session:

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
Ask: “Use `mcp__intelli__intelli_search` to find the current TypeScript release and cite the official source.” A completed call with sources verifies search through the bridge. For a persistent credential, use the [credential-file setup](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/DSH.md#credentials). The [profile guide](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/DSH.md) also covers configuration checks, restart, upgrade and removal.
<a id="requirements"></a><a id="installation"></a><a id="credentials"></a><a id="workspace-and-cache"></a><a id="tools-and-timeouts"></a><a id="verification"></a><a id="removal"></a><a id="evidence-and-limits"></a>
This bundle launches `@curio-data/mcp-intelli-search@0.26.0`. The [compatibility record](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPATIBILITY.md#deepseek-harness-evidence-and-limits) distinguishes installation checks from tests that made a model call.
<a id="pipeline"></a><a id="cache-structure"></a><a id="compatibility"></a><a id="development"></a>
## Documentation

<a id="tools"></a><a id="usage-examples"></a><a id="planned-research-questions"></a><a id="same-day-repeats-of-batch-members"></a>

### Tools and Results

- **[Tools](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/USAGE.md)**

  A quick search is enough for a fact such as a release date. When the answer depends on comparing what several pages say, use research. The examples show how to specify which details to extract and how to submit related questions together.

- **[Research Reports](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/RESEARCH-RESULTS.md)**

  Follow a citation from the report to the saved extraction and the page it came from. The guide explains how to recognise failed sources or evidence left out of the synthesis, and which files to keep if the report needs to be checked later. Those files can contain sensitive queries and page content.

### Installation and Configuration

- **[DeepSeek Harness](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/DSH.md)**

  Install the research tools in a harness profile and check that they appear when that profile starts. The guide also covers changing credentials, updating the bundle and diagnosing missing tools.

### Technical Reference

- **[Research Tuning](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/TUNING.md)**

  Look up a shared setting, its default and what it limits. Page budgets apply per question; extraction limits control how much text reaches each model.

- **[Architecture](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/ARCHITECTURE.md)**

  Trace a research question from the initial search to the saved report. The guide explains why pages are extracted separately before synthesis and how page limits, model budgets and retries affect a run’s cost.

- **[Compatibility](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPATIBILITY.md)**

  Find the checks recorded for a particular host or package version. Each record identifies what was tested, from installing a package or connecting to the server to completing a research call.

- **[Comparison With Other Search Tools](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPARISON.md)**

  Compare what the tools return to the agent and what remains available after the session. The comparison identifies when the alternatives were examined so the findings can be read in context.

[Full changelog](https://github.com/Curio-Data/pi-intelli-search/blob/main/CHANGELOG.md)
## Downloads

Each bar counts package downloads in a week beginning Monday in Coordinated Universal Time (UTC), not distinct users or installations. Installing the DeepSeek Harness bundle can download both the bundle and the server. See the [chart methodology](https://github.com/Curio-Data/pi-intelli-search/blob/main/scripts/README.md#plot-downloadsmts).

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
