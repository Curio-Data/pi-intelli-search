# `Pi` Native Extension

## Prerequisites

Install [`Pi`](https://github.com/earendil-works/pi) 0.86.0 or later. The default models bill one [_OpenRouter_](https://openrouter.ai) account for search, extraction and collation. A session launched with `OPENROUTER_API_KEY` set can use that key. Otherwise sign in or add the key to `Pi`'s `auth.json`:

1. **Sign In With OAuth (Recommended):** run `/login openrouter` in `Pi`. On `Pi` 0.82.0 and later this performs OpenRouter OAuth Proof Key for Code Exchange (PKCE) sign-in and stores a user-controlled key automatically. No manual key paste is required.
2. **Or add a key manually:** create one at [openrouter.ai/keys](https://openrouter.ai/keys), then edit `~/.pi/agent/auth.json`:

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

Local development:

```bash
pi install /path/to/pi-intelli-search
```

At session start the extension adds any missing Sonar entries to `models.json`. In an interactive session, `Added models:` lists the entries just added. If all three were already registered, there is no addition to announce.

## Verify Installation

To check search, make one billed lookup. Start a fresh `Pi` session in the project directory and ask: “Use `intelli_search` to find the current TypeScript release and cite the official source.” Confirm that the tool ran successfully and returned a source. To check fetching, extraction and synthesis as well, run a [research example](USAGE.md#deep-research) and [inspect its report](RESEARCH-RESULTS.md).

Use `/model` to investigate registration. The three entries are `perplexity/sonar`, `perplexity/sonar-pro` and `perplexity/sonar-pro-search`. After editing `models.json`, reopen the picker to refresh the list. An entry does not establish account access or select the model for research; the extension reads `searchModel` from its settings.

## Release Notes After an Update

On `Pi` 1.5.0 and later, the next fresh launch after a package update shows newer package release notes under Extension Updates. The first time `Pi` sees the package, it records the version without showing release notes. Notes come from [`PI_CHANGELOG.md`](../PI_CHANGELOG.md), a native-only changelog generated from the canonical [Changelog](../CHANGELOG.md) and declared to the host through `pi.changelogPath`. Hosts before 1.5.0 ignore the field and the file, so the package behaves the same on the supported floor of `Pi` 0.86.0. Set the top-level `Pi` setting `collapseChangelog` to `true` in `~/.pi/agent/settings.json` to show one line per updated package.

For older npm packages, the [0.9.0 release notes](../CHANGELOG.md#090---2026-05-25) explain why attestations for versions 0.3.1 through 0.8.0 name commits that no longer resolve.

## Customise (Optional)

No configuration is needed to get started. The defaults use OpenRouter for all stages. To limit research to six pages, add this block to `~/.pi/agent/settings.json` or, for a trusted project, `<project>/.pi/settings.json`:

```json
{
  "$schema": "https://pi.dev/schemas/settings.schema.json",
  "pi-intelli-search": {
    "defaultUrls": 6,
    "maxUrls": 6
  }
}
```

`Pi` 1.2.0 publishes the [settings schema](https://pi.dev/schemas/settings.schema.json) referenced by the optional `$schema` line. It provides editor validation and completion for host settings and permits the `pi-intelli-search` namespace without validating or completing its keys. The published [models schema](https://pi.dev/schemas/models.schema.json) accepts the Sonar registrations the extension writes.

See [Model Configuration](PI-CONFIGURATION.md#model-configuration) for model selection, [Configuration Recipes](PI-CONFIGURATION.md#configuration-recipes) for complete examples, and [Settings](PI-CONFIGURATION.md#settings) for defaults and the full reference.

## `Pi` Extension Compatibility

`Pi` 0.86.0 is the minimum supported host. The extension relies on its model registry for authentication and endpoint overrides. For the versions tested and the distinction between local-package tests and published installs, see the [compatibility matrix](COMPATIBILITY.md).

- User interface (UI) notifications and status indicators are guarded with `ctx.hasUI`, so the tools behave cleanly in non-interactive modes (`pi -p`, `--mode json`, remote procedure call (RPC)).
- Page fetching honours the global `httpProxy` setting. The LLM stages already route through `Pi`'s managed HTTP clients, which apply `httpProxy` automatically.
- Retry and timeout are owned by the shared model policy, invoked by native `callLlm()`, independently of `Pi`'s `retry.provider.maxRetries`. Native calls force SDK `maxRetries: 0`. Configured backoff and application timeout apply inside `intelli_research`; the three standalone tools retain their one-attempt, no-application-timeout behaviour.
