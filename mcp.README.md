<!-- Generated from the repository README.md by scripts/generate-package-readmes.mjs. Edit the root README.md, then run npm run generate:readmes. -->

# mcp-intelli-search

[![npm version](https://img.shields.io/npm/v/@curio-data/mcp-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/mcp-intelli-search)
[![npm downloads](https://img.shields.io/npm/dt/@curio-data/mcp-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/mcp-intelli-search)
[![node](https://img.shields.io/badge/node-%E2%89%A522-blue)](https://nodejs.org/)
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

- [Features](#features)
- [Quick Start](#quick-start)
  - [MCP Server](#mcp-server)
- [Documentation](#documentation)
  - [Tools and Results](#tools-and-results)
  - [Installation and Configuration](#installation-and-configuration)
  - [Technical Reference](#technical-reference)
- [Downloads](#downloads)
- [Sponsor](#sponsor)
- [Licence](#licence)

<!-- TOC:END -->

<a id="use-with-other-hosts"></a>
<a id="install"></a>
## Quick Start

<a id="cost"></a>
The default models use one [_OpenRouter_](https://openrouter.ai/keys) key with credit. The first lookup bills that account, separately from any host subscription. Research adds extraction and synthesis calls; a batch has a page budget **per question**. Search, extraction and synthesis models can be selected independently. See the [cost estimate](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/ARCHITECTURE.md#cost-estimate) before changing models or increasing the page count.

### MCP Server

<a id="route-a-direct-mcp-configuration"></a><a id="generic-mcp-host"></a><a id="route-b-claude-code-plugin"></a><a id="claude-code-plugin"></a><a id="claude-code"></a><a id="route-c-codex-plugin"></a><a id="codex"></a>
`@curio-data/mcp-intelli-search` serves the research tools to Model Context Protocol (MCP) hosts. Choose one registration route. The example uses the [_Codex_](https://developers.openai.com/codex/plugins) plugin; [Claude Code plugins and direct registration](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/MCP.md#registration-routes) and [generic stdio hosts](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/MCP.md#generic-mcp-host) have separate instructions. The server requires Node.js 22 or later with `node` and `npx` on `PATH`; its native fetch assets have been verified on Linux x86-64.

From the project directory, add the plugin from the current marketplace catalogue:

```bash
codex plugin marketplace add Curio-Data/pi-intelli-search
codex plugin add intelli-search --marketplace curio-data-plugins
```

In Bash, set `MCP_PACKAGE` to the exact package argument after `--package` in the installed plugin's `.mcp.json`, including its version. This runs setup from the same server version the plugin launches. Before entering the OpenRouter key, check the [credential path using the same `XDG_CONFIG_HOME` as Codex](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/MCP.md#codex). By default setup writes a private file in the user's configuration directory. If `apiKeyFile` selects another file, setup replaces its contents, even if it is in the project; DeepSeek Harness is affected if it uses that file too. Wait for `Setup complete.` before starting Codex. An exported `OPENROUTER_API_KEY` takes precedence over the stored key:

```bash
(
  set +x
  set +a
  unset key || exit 1
  IFS= read -r -s -p 'OpenRouter API key: ' key || exit 1
  printf '\n'
  printf '%s\n' "$key" | npx -y --package "${MCP_PACKAGE:?Set MCP_PACKAGE from the installed plugin}" mcp-intelli-search setup
)
```

<a id="configuration"></a><a id="tuning"></a><a id="verification"></a><a id="filesystem-and-privacy-boundaries"></a><a id="mcp-server-reference"></a>
Run `codex` from the project directory and ask: “Use `intelli_search` to find the current TypeScript release and cite the official source.” Confirm a successful MCP tool call and an answer with sources. A connected server alone does not verify inference. See the [server guide](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/MCP.md) for configuration, verification and troubleshooting.

For other hosts, see the [package chooser](https://github.com/Curio-Data/pi-intelli-search/blob/main/README.md#three-packages-one-engine).

<a id="pipeline"></a><a id="cache-structure"></a><a id="compatibility"></a><a id="development"></a>
## Documentation

<a id="tools"></a><a id="usage-examples"></a><a id="planned-research-questions"></a><a id="same-day-repeats-of-batch-members"></a>

### Tools and Results

- **[Tools](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/USAGE.md)**

  A quick search is enough for a fact such as a release date. When the answer depends on comparing what several pages say, use research. The examples show how to specify which details to extract and how to submit related questions together.

- **[Research Reports](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/RESEARCH-RESULTS.md)**

  Follow a citation from the report to the saved extraction and the page it came from. The guide explains how to recognise failed sources or evidence left out of the synthesis, and which files to keep if the report needs to be checked later. Those files can contain sensitive queries and page content.

### Installation and Configuration

- **[MCP Server](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v0.26.0/docs/MCP.md)**

  Connect the standalone server to Codex, Claude Code or another Model Context Protocol host. Each route explains where the server gets its credentials and how to check that the host can call its tools.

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
