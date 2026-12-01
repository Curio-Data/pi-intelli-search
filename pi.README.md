<!-- Generated from the repository README.md by scripts/generate-package-readmes.mjs. Edit the root README.md, then run npm run generate:readmes. -->

# pi-intelli-search

[![npm version](https://img.shields.io/npm/v/@curio-data/pi-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/pi-intelli-search)
[![npm downloads](https://img.shields.io/npm/dt/@curio-data/pi-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/pi-intelli-search)
[![pi compatible](https://img.shields.io/badge/pi-%E2%89%A50.86.0-blueviolet)](https://github.com/earendil-works/pi)
[![license](https://img.shields.io/badge/license-Apache--2.0-green)](https://github.com/Curio-Data/pi-intelli-search/blob/main/LICENSE)
![tests](https://img.shields.io/badge/test%3Aall-1252%20passing-brightgreen)

`intelli-search` lets a coding agent look up a fact or compare evidence from several web pages. A quick search returns an answer and a source list. A completed research run also saves a report, the fetched pages and their extractions in the project.

<p align="center">
  <img src="https://raw.githubusercontent.com/Curio-Data/pi-intelli-search/main/docs/images/01.png" alt="Research in five stages: search, fetch pages, extract relevant text, collate the findings, then suggest related cached reports." width="800" />
</p>

<a id="what-it-adds-over-other-extensions"></a>
## Features

- **Tool choice.** Use `intelli_search` for a fact such as a release date. Use `intelli_research` when the answer depends on what the pages themselves say.
- **Focused extraction.** The engine compares available HTML and Markdown versions and extracts the material relevant to the question. The agent receives the synthesis without loading each page into the conversation.
- **Check the evidence.** A research report links its source references to saved extractions and fetched pages. It identifies failed sources and distinguishes guessed addresses from citations. A matching reference makes a claim inspectable; it does not establish that the claim is true.
- **Ask several planned questions together.** One research call can return a separate answer per question or combine related questions into one report. The [native batch benchmark](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/BENCHMARKS.md#batch-research-on-the-native-host) compares a batch with five separate calls.
- **Revisit earlier work.** Open a report or its saved sources in the project's `.search/` directory. After fresh research, the agent can also see suggestions for related cached reports.

For example, ask: **“Use `intelli_research` to check the write limits for Cloudflare Workers KV against the official documentation. Keep the thresholds and error messages.”** To check the exact wording of a limit, follow its source reference from the report to the saved page.

## Contents

<!-- TOC:START -->

- [Features](#features)
- [Quick Start](#quick-start)
  - [`Pi` Native Extension](#pi-native-extension)
- [Documentation](#documentation)
- [Downloads](#downloads)
- [Sponsor](#sponsor)
- [Licence](#licence)

<!-- TOC:END -->

<a id="use-with-other-hosts"></a>
<a id="install"></a>
## Quick Start

<a id="cost"></a>
The default models use one [_OpenRouter_](https://openrouter.ai/keys) key with credit. The first lookup bills that account, separately from any host subscription. Research adds extraction and synthesis calls; a batch has a page budget **per question**. Search, extraction and synthesis models can be selected independently. See the [cost estimate](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/ARCHITECTURE.md#cost-estimate) before changing models or increasing the page count.

### `Pi` Native Extension

Install the extension for [`Pi`](https://github.com/earendil-works/pi) 0.86.0 or later:

```bash
pi install npm:@curio-data/pi-intelli-search
```

Start a fresh `Pi` session in the project directory and run `/login openrouter` if OpenRouter is not already authenticated. No settings file is required. Ask: “Use `intelli_search` to find the current TypeScript release and cite the official source.” A completed tool call and a cited answer confirm that search works.

<a id="settings"></a><a id="settings-reference"></a><a id="configuration-recipes"></a><a id="model-configuration"></a>
See the [native installation guide](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/PI.md) for other credential and installation routes, or [native configuration recipes](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/PI-CONFIGURATION.md) to change models and page limits.

<a id="pipeline"></a><a id="cache-structure"></a><a id="compatibility"></a><a id="development"></a>
## Documentation

<a id="tools"></a><a id="usage-examples"></a><a id="planned-research-questions"></a><a id="same-day-repeats-of-batch-members"></a>

- [Use the tools](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/USAGE.md): focused prompts, source selection, manual calls and batch examples.
- [Inspect a saved report](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/RESEARCH-RESULTS.md): source references, missing or truncated evidence, cached files and [same-day repeats of batch members](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/RESEARCH-RESULTS.md#same-day-repeats-of-batch-members). The cache can contain sensitive queries and page content.
- [Understand the engine](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/ARCHITECTURE.md): pipeline, model budgets, telemetry and estimated cost. See also the [component and licence inventory](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPONENTS.md).
- [Check compatibility](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPATIBILITY.md), [compare search extensions](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/COMPARISON.md) or [read the changelog](https://github.com/Curio-Data/pi-intelli-search/blob/main/CHANGELOG.md).
- Configure `Pi`: [installation and authentication](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/PI.md), [settings reference](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/PI-CONFIGURATION.md#settings-reference) and [recipes](https://github.com/Curio-Data/pi-intelli-search/blob/main/docs/PI-CONFIGURATION.md#configuration-recipes). The [0.9.0 release notes](https://github.com/Curio-Data/pi-intelli-search/blob/main/CHANGELOG.md#090---2026-05-25) explain why npm attestations for versions 0.3.1 through 0.8.0 name commits that no longer resolve.
- [Choose another host](https://github.com/Curio-Data/pi-intelli-search/blob/main/README.md#three-packages-one-engine): native `Pi`, standalone MCP or the DeepSeek Harness profile bundle.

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
