<!-- packages:dsh hidden
# Intelli Search for DeepSeek Harness

For the installed bundle, use the [setup guide shipped with its pinned release](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v{{MCP_VERSION}}/plugins/dsh/README.md), including [credential setup](https://github.com/Curio-Data/pi-intelli-search/blob/mcp-v{{MCP_VERSION}}/plugins/dsh/README.md#credentials). In an unreleased preview, contents and guide links below can name sections or files added after that tag. The shipped guide is the working route in that case.

[![npm version](https://img.shields.io/npm/v/@curio-data/dsh-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/dsh-intelli-search)
[![npm downloads](https://img.shields.io/npm/dt/@curio-data/dsh-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/dsh-intelli-search)
-->
<!-- packages:mcp hidden
# mcp-intelli-search

[![npm version](https://img.shields.io/npm/v/@curio-data/mcp-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/mcp-intelli-search)
[![npm downloads](https://img.shields.io/npm/dt/@curio-data/mcp-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/mcp-intelli-search)
[![node](https://img.shields.io/badge/node-%E2%89%A522-blue)](https://nodejs.org/)
-->
<!-- packages:pi -->
# pi-intelli-search

[![npm version](https://img.shields.io/npm/v/@curio-data/pi-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/pi-intelli-search)
[![npm downloads](https://img.shields.io/npm/dt/@curio-data/pi-intelli-search?color=blue)](https://www.npmjs.com/package/@curio-data/pi-intelli-search)
[![pi compatible](https://img.shields.io/badge/pi-%E2%89%A50.86.0-blueviolet)](https://github.com/earendil-works/pi)
<!-- /packages -->
<!-- packages:pi,mcp,dsh -->
[![license](https://img.shields.io/badge/license-Apache--2.0-green)](./LICENSE)
![test:all: 1,340 passing](https://img.shields.io/badge/test%3Aall-1340%20passing-brightgreen)

`intelli-search` lets a coding agent look up a fact or compare evidence from several web pages. A quick search returns an answer and a source list. A completed research run also saves a report, the collected page text and the successful extractions as separate files under `.search/` by default.

<p align="center">
  <img src="docs/images/01.png" alt="Research in five stages: search, fetch pages, extract relevant text, collate the findings, then suggest related cached reports." width="800" />
</p>

<a id="what-it-adds-over-other-extensions"></a>
## Features

- **Tool choice.** Use `intelli_search` for a fact such as a release date. Use `intelli_research` when the answer depends on what the pages themselves say.
- **Focused extraction.** The engine compares available HTML and Markdown versions and extracts the material relevant to the question. The agent receives the synthesis without loading each page into the conversation.
- **Check the evidence.** A research report links its source references to saved extractions and fetched pages. It identifies failed sources and distinguishes guessed addresses from citations. A matching reference makes a claim inspectable; it does not establish that the claim is true.
- **Ask several planned questions together.** A batch can return separate answers or request a merged report for related questions. If the next question depends on a finding, ask it after the first result. The [native batch benchmark](docs/BENCHMARKS.md#batch-research-on-the-native-host) compares a batch with five separate calls.
- **Revisit earlier work.** Open the report path returned by the tool to revisit its evidence. After fresh research, the agent can also see suggestions for related cached reports.

For example, ask: **“Use `intelli_research` to check the write limits for Cloudflare Workers KV against the official documentation. Keep the thresholds and error messages.”** To check the exact wording of a limit, follow its source reference from the report to the saved page.
<!-- /packages -->

<!-- packages:none -->
## Three Packages, One Engine

| Host | Package | Quick Start |
|---|---|---|
| `Pi` | `@curio-data/pi-intelli-search` uses native authentication and models | [`Pi` native extension](#pi-native-extension) |
| Codex, Claude Code or another Model Context Protocol (MCP) host | `@curio-data/mcp-intelli-search` serves MCP directly or through a host plugin | [MCP server](#mcp-server) |
| DeepSeek Harness | `@curio-data/dsh-intelli-search` launches a pinned MCP server from a harness profile | [DeepSeek Harness](#deepseek-harness) |
<!-- /packages -->

## Contents

<!-- TOC:START -->

- [Features](#features)
- [Three Packages, One Engine](#three-packages-one-engine)
- [Quick Start](#quick-start)
  - [`Pi` Native Extension](#pi-native-extension)
  - [MCP Server](#mcp-server)
  - [DeepSeek Harness](#deepseek-harness)
- [Documentation](#documentation)
  - [Tools and Results](#tools-and-results)
  - [Installation and Configuration](#installation-and-configuration)
  - [Technical Reference](#technical-reference)
- [Project Background](#project-background)
- [Downloads](#downloads)
- [Sponsor](#sponsor)
- [Licence](#licence)

<!-- TOC:END -->
<!-- packages:dsh hidden
{{DSH_CONTENTS}}
-->

<!-- packages:pi,mcp,dsh -->
<a id="use-with-other-hosts"></a>
<a id="install"></a>
## Quick Start

<a id="cost"></a>
The default models use one [_OpenRouter_](https://openrouter.ai/keys) key with credit. The first lookup bills that account, separately from any host subscription. Research adds extraction and synthesis calls; a batch has a page budget **per question**. Search, extraction and synthesis models can be selected independently. See the [cost estimate](docs/ARCHITECTURE.md#cost-estimate) before changing models or increasing the page count.
<!-- /packages -->

<!-- packages:pi -->
### `Pi` Native Extension

Install the extension for [`Pi`](https://github.com/earendil-works/pi) 0.86.0 or later:

```bash
pi install npm:@curio-data/pi-intelli-search
```

Start a fresh `Pi` session in the project directory and run `/login openrouter` if OpenRouter is not already authenticated. No settings file is required. Ask: “Use `intelli_search` to find the current TypeScript release and cite the official source.” A completed tool call and a cited answer confirm that search works.

<a id="settings"></a><a id="settings-reference"></a><a id="configuration-recipes"></a><a id="model-configuration"></a>
See the [native installation guide](docs/PI.md) for other credential and installation routes, or [native configuration recipes](docs/PI-CONFIGURATION.md) to change models and page limits.
<!-- /packages -->

<!-- packages:mcp -->
### MCP Server

<a id="route-a-direct-mcp-configuration"></a><a id="generic-mcp-host"></a><a id="route-b-claude-code-plugin"></a><a id="claude-code-plugin"></a><a id="claude-code"></a><a id="route-c-codex-plugin"></a><a id="codex"></a>
`@curio-data/mcp-intelli-search` serves the research tools to Model Context Protocol (MCP) hosts. Choose one registration route. The example uses the [_Codex_](https://developers.openai.com/codex/plugins) plugin; [Claude Code plugins and direct registration](docs/MCP.md#registration-routes) and [generic stdio hosts](docs/MCP.md#generic-mcp-host) have separate instructions. The server requires Node.js 22 or later with `node` and `npx` on `PATH`; its native fetch assets have been verified on Linux x86-64.

From the project directory, add the plugin:

```bash
codex plugin marketplace add Curio-Data/pi-intelli-search
codex plugin add intelli-search --marketplace curio-data-plugins
```

In Bash, enter the OpenRouter key at the hidden prompt. Setup writes to a private per-user file, not to the project. If the configuration already selects a key file, setup replaces its contents; this affects DeepSeek Harness too if it uses that file. Wait for `Setup complete.` before starting Codex. An exported `OPENROUTER_API_KEY` takes precedence over the stored key:

```bash
(
  set +x
  set +a
  unset key || exit 1
  IFS= read -r -s -p 'OpenRouter API key: ' key || exit 1
  printf '\n'
  printf '%s\n' "$key" | npx -y --package @curio-data/mcp-intelli-search mcp-intelli-search setup
)
```

<a id="configuration"></a><a id="tuning"></a><a id="verification"></a><a id="filesystem-and-privacy-boundaries"></a><a id="mcp-server-reference"></a>
Run `codex` from the project directory and ask: “Use `intelli_search` to find the current TypeScript release and cite the official source.” Confirm a successful MCP tool call and an answer with sources. A connected server alone does not verify inference. See the [server guide](docs/MCP.md) for configuration, verification and troubleshooting.
<!-- /packages -->

<!-- packages:dsh -->
### DeepSeek Harness

The [_DeepSeek Harness_](https://github.com/deepseek-ai/deepseek-harness) profile bundle installs the research skill and starts the standalone server. Use `dsh` in the range `>=0.2.2-rc.1 <0.3.0`, Node.js 24.9 or later, and `node`, `npx` and `pnpm` on `PATH`. The first start downloads the server. See [verified hosts and platforms](docs/COMPATIBILITY.md#deepseek-harness-evidence-and-limits).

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
Ask: “Use `mcp__intelli__intelli_search` to find the current TypeScript release and cite the official source.” A completed call with sources verifies search through the bridge. For a persistent credential, use the [credential-file setup](docs/DSH.md#credentials). The [profile guide](docs/DSH.md) also covers configuration checks, restart, upgrade and removal.
<!-- /packages -->
<!-- packages:dsh hidden
<a id="requirements"></a><a id="installation"></a><a id="credentials"></a><a id="workspace-and-cache"></a><a id="tools-and-timeouts"></a><a id="verification"></a><a id="removal"></a><a id="evidence-and-limits"></a>
This bundle launches `@curio-data/mcp-intelli-search@{{MCP_VERSION}}`. The [compatibility record](docs/COMPATIBILITY.md#deepseek-harness-evidence-and-limits) distinguishes installation checks from tests that made a model call.
-->

<!-- packages:pi,mcp hidden
For other hosts, see the [package chooser](README.md#three-packages-one-engine).
-->

<!-- packages:pi,mcp,dsh -->
<a id="pipeline"></a><a id="cache-structure"></a><a id="compatibility"></a><a id="development"></a>
## Documentation

<a id="tools"></a><a id="usage-examples"></a><a id="planned-research-questions"></a><a id="same-day-repeats-of-batch-members"></a>

### Tools and Results

- **[Tools](docs/USAGE.md)**

  A quick search is enough for a fact such as a release date. When the answer depends on comparing what several pages say, use research. The examples show how to specify which details to extract and how to submit related questions together.

- **[Research Reports](docs/RESEARCH-RESULTS.md)**

  Follow a citation from the report to the saved extraction and the page it came from. The guide explains how to recognise failed sources or evidence left out of the synthesis, and which files to keep if the report needs to be checked later. Those files can contain sensitive queries and page content.

### Installation and Configuration
<!-- /packages -->
<!-- packages:pi -->

- **[`Pi` Installation](docs/PI.md)**

  Install the native extension, connect it to a model provider and verify it with a first search. The guide distinguishes a model appearing in `Pi` from a successful call to that model.

- **[`Pi` Configuration](docs/PI-CONFIGURATION.md)**

  The recipes show how to change models, limit the number of pages or use different settings for one project.
<!-- /packages -->
<!-- packages:mcp -->

- **[MCP Server](docs/MCP.md)**

  Connect the standalone server to Codex, Claude Code or another Model Context Protocol host. Each route explains where the server gets its credentials and how to check that the host can call its tools.
<!-- /packages -->
<!-- packages:dsh -->

- **[DeepSeek Harness](docs/DSH.md)**

  Install the research tools in a harness profile and check that they appear when that profile starts. The guide also covers changing credentials, updating the bundle and diagnosing missing tools.
<!-- /packages -->
<!-- packages:pi,mcp,dsh -->

### Technical Reference
<!-- /packages -->
<!-- packages:pi,mcp -->

- **[Research Tuning](docs/TUNING.md)**

  Look up a shared setting, its default and what it limits. Page budgets apply per question; extraction limits control how much text reaches each model.
<!-- /packages -->
<!-- packages:dsh hidden

- **[Research Tuning](packages/mcp/README.md#tuning)**

  Look up the settings for the server version launched by this bundle.
-->
<!-- packages:pi,mcp,dsh -->

- **[Architecture](docs/ARCHITECTURE.md)**

  Trace a research question from the initial search to the saved report. The guide explains why pages are extracted separately before synthesis and how page limits, model budgets and retries affect a run’s cost.

- **[Compatibility](docs/COMPATIBILITY.md)**

  Find the checks recorded for a particular host or package version. Each record identifies what was tested, from installing a package or connecting to the server to completing a research call.

- **[Comparison With Other Search Tools](docs/COMPARISON.md)**

  Compare what the tools return to the agent and what remains available after the session. The comparison identifies when the alternatives were examined so the findings can be read in context.

[Full changelog](CHANGELOG.md)
<!-- /packages -->

<!-- packages:none -->
## Project Background

- **[Development Guide](scripts/README.md#development)**

  The maintainer guide covers building and testing the packages, generating their READMEs and the use of language models during development.

- **[Launch Post](https://blog.curiodata.pro/posts/22-pi-intelli-search/)**

  The launch post explains the design choices behind the original `Pi` extension.
<!-- /packages -->

<!-- packages:pi,mcp,dsh -->
## Downloads

Each bar counts package downloads in a week beginning Monday in Coordinated Universal Time (UTC), not distinct users or installations. Installing the DeepSeek Harness bundle can download both the bundle and the server. See the [chart methodology](scripts/README.md#plot-downloadsmts).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/downloads-dark.svg">
    <img alt="Stacked weekly npm downloads for the native Pi extension, MCP server and DeepSeek Harness bundle" src="docs/images/downloads-light.svg" width="800" />
  </picture>
</p>

## Sponsor

<img src="docs/images/sponsor.png" alt="Banner image for &quot;Curio Data Pro.&quot; A cartoon robot detective in a deerstalker hat and brown cape peers through binoculars on the left, beside a bordered logo reading &quot;CURIO DATA PRO&quot; in dark red serif type. The background is a stylised steampunk harbour scene featuring a docked submarine, a steam locomotive pulling into a quayside station, gas street lamps, industrial cranes, and brick warehouses under a hazy sky." width="800" />

**[Curio Data Pro Ltd](https://blog.curiodata.pro/)** sponsors this project. _Curio Data Pro_ is a data consultancy serving _Rail_, _Naval Design_, _Aviation_, and _Offshore Energy_, combining 20+ years of _Chartered Engineer_ experience with _Data Science_ and _DevOps_ capabilities.

[Blog](https://blog.curiodata.pro/) | [LinkedIn](https://www.linkedin.com/company/curio-data-pro-ltd/)

<a id="license"></a>
## Licence

Copyright 2026 Ashraf Miah, Curio Data Pro Ltd.

Licensed under the [Apache License, Version 2.0](./LICENSE).
<!-- /packages -->
<!-- packages:dsh hidden

The bundle contains no third-party code, so it carries no `NOTICE`. Its [LICENSE](plugins/dsh/LICENSE) is included in the package. The MCP server it launches is a separate package with its own [LICENSE](LICENSE) and a [NOTICE](NOTICE) for the third-party software it includes or uses.
-->
