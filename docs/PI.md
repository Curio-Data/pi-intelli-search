# `Pi` Native Extension

## Prerequisites

Install [`Pi`](https://github.com/earendil-works/pi) 0.86.0 or later. The default research models use one [_OpenRouter_](https://openrouter.ai) account with credit. The interactive host also needs access to its own chat model to send the test prompt. If the host uses another provider, authenticate that provider separately.

A session launched with `OPENROUTER_API_KEY` set can use that key. Otherwise choose one of these routes:

1. **Browser sign-in:** Run `/login openrouter` in `Pi` and complete the sign-in flow. `Pi` stores the resulting key.
2. **Manual key:** Create a key at [openrouter.ai/keys](https://openrouter.ai/keys). Add the entry below to `auth.json` in the active agent directory (`~/.pi/agent/` by default). Keep other providers' entries and do not commit the file:

```json
{
  "openrouter": {
    "type": "api_key",
    "key": "sk-or-v1-..."
  }
}
```

For providers other than OpenRouter, see [Model Configuration](PI-CONFIGURATION.md#model-configuration).

## Install the Extension

From `npm` (recommended):

```bash
pi install npm:@curio-data/pi-intelli-search
```

From _GitHub_:

```bash
pi install git:github.com/Curio-Data/pi-intelli-search
```

For local development, [build the checkout](../scripts/README.md#development) before loading it:

```bash
pi install /path/to/pi-intelli-search
```

At session start the extension adds any missing Sonar entries to `models.json`. In an interactive session, `Added models:` lists the entries just added. If all three were already registered, there is no addition to announce.

## Verify Installation

To check search, make one billed lookup. Start a fresh `Pi` session in the project directory and ask: “Use `intelli_search` to find the current TypeScript release and cite the official source.” Confirm that the tool ran successfully and returned a source. To check fetching, extraction and synthesis as well, run a [research example](USAGE.md#deep-research) and [inspect its report](RESEARCH-RESULTS.md). Confirm that this call returned a synthesis and saved a report for this attempt. A failure report or a preserved earlier result is not a pass.

Use `/model` to investigate registration. The three entries are `perplexity/sonar`, `perplexity/sonar-pro` and `perplexity/sonar-pro-search`. After editing `models.json`, reopen the picker to refresh the list. An entry does not establish account access or select the model for research; the extension reads `searchModel` from its settings.

## Release Notes After an Update

On `Pi` 1.5.0 and later, start a fresh session after an update to see new notes under Extension Updates. On first installation there are no update notes: the host records the installed version for the next comparison. The [native changelog](../PI_CHANGELOG.md) is also available on older hosts. Set the top-level `Pi` setting `collapseChangelog` to `true` in `~/.pi/agent/settings.json` to show one line per updated package.

For older npm packages, the [0.9.0 release notes](../CHANGELOG.md#090---2026-05-25) explain why attestations for versions 0.3.1 through 0.8.0 name commits that no longer resolve.

## Customise (Optional)

No extension settings are needed for the default models. To limit each research question to six pages, merge the keys below into `~/.pi/agent/settings.json` or, for one trusted project, `<project>/.pi/settings.json`. Keep unrelated settings. A batch applies the six-page limit to each question separately:

```json
{
  "$schema": "https://pi.dev/schemas/settings.schema.json",
  "pi-intelli-search": {
    "defaultUrls": 6,
    "maxUrls": 6
  }
}
```

Start a fresh session to load the settings. The optional [`$schema` line](https://pi.dev/schemas/settings.schema.json) helps editors validate host settings, but does not check the extension keys inside `pi-intelli-search`.

See [Model Configuration](PI-CONFIGURATION.md#model-configuration) for model selection, [Configuration Recipes](PI-CONFIGURATION.md#configuration-recipes) for complete examples, and the [research tuning reference](TUNING.md) for shared settings and defaults.

## `Pi` Extension Compatibility

`Pi` 0.86.0 is the minimum supported host. The extension relies on its model registry for authentication and endpoint overrides. For the versions tested and the distinction between local-package tests and published installs, see the [compatibility matrix](COMPATIBILITY.md).

- In print and other non-interactive modes, rely on the returned tool result rather than the interactive status indicators.
- A global `httpProxy` is not a fetch-only setting. Page fetching honours it, and model requests using `Pi`'s managed network client can go through the same gateway. Account for both before selecting a metered proxy.
- Configure research retries and timeouts in the extension's settings, not through `Pi`'s `retry.provider.maxRetries`. When called individually, the native search, extraction and collation tools make one model attempt without the research timer.
