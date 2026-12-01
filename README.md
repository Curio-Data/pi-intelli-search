<!-- packages:dsh hidden
# Intelli Search for DeepSeek Harness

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
![tests](https://img.shields.io/badge/test%3Aall-1252%20passing-brightgreen)

`intelli-search` gives a coding agent a cited answer for a quick lookup, or a multi-page research report with its sources saved in the project for inspection.

<p align="center">
  <img src="docs/images/01.png" alt="PI-Intelli Search: a five-stage research pipeline diagram arranged in a clockwise cycle. The five labelled stages, each enclosed in a laurel-wreath medallion, are Search (top, depicted as a magnifying glass over an open book), Fetch (right, a hand retrieving a document from shelves), Extract (bottom-right, a distillation apparatus), Collate (bottom-left, stacked books and filing boxes), and Cache &amp; Suggest (left, a treasure chest with an envelope). Copper-coloured arrows connect the stages in sequence. The background is decorated with pen-and-ink botanical and scholarly motifs including quill pens, ink bottles, scrolls, globes, hourglasses, and open books." width="800" />
</p>

<a id="what-it-adds-over-other-extensions"></a>
## Features

- **Choose the depth.** Get a cited answer with `intelli_search`, or use `intelli_research` to read several pages and compare what they say.
- **Keep raw pages out of the conversation.** The engine compares HTML and Markdown versions, extracts passages relevant to the question and synthesises the findings. Give it a focus such as “keep the limits and error messages” to retain the technical detail that matters.
- **Check the evidence.** A research report links its source references to saved extractions and fetched pages. It identifies failed sources and distinguishes guessed addresses from citations. A matching reference makes a claim inspectable; it does not establish that the claim is true.
- **Ask several planned questions together.** One research call can return a separate answer per question or combine related questions into one report. The [native batch benchmark](docs/BENCHMARKS.md#batch-research-on-the-native-host) compares a batch with five separate calls.
- **Revisit earlier work.** Open a report or its saved sources in the project's `.search/` directory. After fresh research, the agent can also see suggestions for related cached reports.

For example, ask: **“Use `intelli_research` to check the write limits for Cloudflare Workers KV against the official documentation. Keep the thresholds and error messages.”** The agent receives a synthesis; the fetched pages remain available for checking the wording of a particular limit.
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

In Bash, store the OpenRouter key through standard input. Wait for `Setup complete.` before starting Codex:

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
This bundle launches `@curio-data/mcp-intelli-search@{{MCP_VERSION}}`. See the [operator guide](docs/DSH.md) for detailed setup and the [compatibility record](docs/COMPATIBILITY.md#deepseek-harness-evidence-and-limits) for separate installation and inference checks.
-->

<!-- packages:pi,mcp,dsh -->
<a id="pipeline"></a><a id="cache-structure"></a><a id="compatibility"></a><a id="development"></a>
## Documentation

<a id="tools"></a><a id="usage-examples"></a><a id="planned-research-questions"></a><a id="same-day-repeats-of-batch-members"></a>

- [Use the tools](docs/USAGE.md): focused prompts, source selection, manual calls and batch examples.
- [Inspect a saved report](docs/RESEARCH-RESULTS.md): source references, missing or truncated evidence, cached files and [same-day repeats of batch members](docs/RESEARCH-RESULTS.md#same-day-repeats-of-batch-members). The cache can contain sensitive queries and page content.
- [Understand the engine](docs/ARCHITECTURE.md): pipeline, model budgets, telemetry and estimated cost. See also the [component and licence inventory](docs/COMPONENTS.md).
- [Check compatibility](docs/COMPATIBILITY.md), [compare search extensions](docs/COMPARISON.md) or [read the changelog](CHANGELOG.md).
<!-- /packages -->
<!-- packages:pi -->
- Configure `Pi`: [installation and authentication](docs/PI.md), [settings reference](docs/PI-CONFIGURATION.md#settings-reference) and [recipes](docs/PI-CONFIGURATION.md#configuration-recipes). The [0.9.0 release notes](CHANGELOG.md#090---2026-05-25) explain why npm attestations for versions 0.3.1 through 0.8.0 name commits that no longer resolve.
<!-- /packages -->
<!-- packages:mcp -->
- Operate the MCP server: [host registration](docs/MCP.md#registration-routes), [tuning](docs/MCP.md#tuning) and [troubleshooting](docs/MCP.md#timeouts-and-troubleshooting).
<!-- /packages -->
<!-- packages:dsh -->
- Operate a DeepSeek Harness profile: [installation](docs/DSH.md#installation), [credentials](docs/DSH.md#credentials) and [verification](docs/DSH.md#verification).
<!-- /packages -->
<!-- packages:pi,mcp hidden
- [Choose another host](README.md#three-packages-one-engine): native `Pi`, standalone MCP or the DeepSeek Harness profile bundle.
-->
<!-- packages:none -->
- [Build and maintain the project](scripts/README.md#development), including package README generation and the [use of language models in development](scripts/README.md#use-of-large-language-models).
- [Read the launch post](https://blog.curiodata.pro/posts/22-pi-intelli-search/) for the original design rationale.
<!-- /packages -->

<!-- packages:pi,mcp,dsh -->
## Downloads

Weekly package downloads, not distinct users or installations. Installing the DeepSeek Harness bundle can download both the bundle and the server. See the [chart methodology](scripts/README.md#plot-downloadsmts).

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
