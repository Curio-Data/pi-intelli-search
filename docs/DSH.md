# DeepSeek Harness Profile Guide

`@curio-data/dsh-intelli-search` adds cited web search and multi-page research to a [_DeepSeek Harness_](https://github.com/deepseek-ai/deepseek-harness) (`dsh`) profile. It is a configuration bundle, not an extension. For first use, [install the bundle](#installation) in the intended profile and [check the configuration](#verification). Neither step needs a provider key. Then [supply a credential](#credentials) and [make a billed lookup](#first-lookup) to check provider access. For an existing profile, see [upgrade and removal](#upgrade-restart-and-removal), [configuration](#configuration) or [troubleshooting](#troubleshooting).

The bundle installs the research skill and starts a pinned version of the standalone Model Context Protocol (MCP) server, [`@curio-data/mcp-intelli-search`](https://www.npmjs.com/package/@curio-data/mcp-intelli-search). The server uses [_OpenRouter_](https://openrouter.ai) for inference and saves research reports under `.search/` by default.

The harness names the server `intelli`, so the four tools appear as:

| Tool | Use |
|---|---|
| `mcp__intelli__intelli_search` | Quick search: one concise answer with numbered sources, for facts, current versions and release dates. No page fetching or extraction |
| `mcp__intelli__intelli_research` | Research: select up to `maxUrls` pages per question and synthesise the successful extractions. For several planned questions, use `batchMode: "independent"` for separate results or `"expansion"` to request a merged report as well |
| `mcp__intelli__intelli_extract` | Extract the material relevant to a question from supplied page text; this tool does not fetch the page |
| `mcp__intelli__intelli_collate` | Deduplicate and synthesise extractions into a cached report |

Start with a quick search; use research for comparisons, detailed analysis or a gap a search answer leaves. Research fetches the selected pages and adds billed model calls for extraction and synthesis when it reaches those stages.

<a id="requirements"></a>
## Prerequisites

- `dsh` within the bundle's declared range, `>=0.2.2-rc.1 <0.3.0`. The range is a compatibility declaration; Evidence and Limits names the versions tested.
- Node.js 24.9 or later, the harness's own floor, with `node` and `npx` on `PATH`. The bridge row starts the server through `npx`.
- For the `dsh plugin` commands below, put `pnpm` on `PATH` unless the launcher supplies its own package manager. The `pnpmCommand` setting configures the in-harness plugin manager, not these commands.
- Registry access to install the bundle by name and to download the pinned server on its first uncached invocation. The configuration check can trigger that download before the profile starts.
- An OpenRouter API key on an account with credit. Provider inference bills that account, separately from any harness subscription. Installing the bundle and inspecting its profile do not require the key.
- Linux for verified operation. The server's native fetch assets are verified on Linux x86-64 only, and every recorded check of this bundle ran on Linux; _macOS_ and _Windows_ are not verified.

## Installation

From the project directory, open [_Bash_](https://www.gnu.org/software/bash/) and install into the profile the harness will start: the name given to `--profile`. The examples use the shipped `web` profile. Replace `web` with the actual profile name in every command; installing into a different profile leaves the running one without the tools. The installation checks used an isolated profile based on the headless template, not the shipped Web profile.

```bash
profile=web
dsh plugin --profile "$profile" add @curio-data/dsh-intelli-search
```

If the profile is already running in the Web interface, the harness documents a separate route: open **Plugins**, select **Add plugin** and enter `@curio-data/dsh-intelli-search`. When installation finishes, select **Enable now**. Closing the dialog instead leaves the bundle installed but disabled. This project's installation checks use the command line only.

<a id="verification"></a>
## Profile and Configuration Check

From the project directory, inspect the profile selected during installation. The command-line route does not require the profile to be running. Look for `intelli-search-skill`, which registers the skill, and `mcp-intelli-search`, which tells the harness which server to launch. The dump shows what the profile would load; it does not start the server or prove tool discovery.

```bash
profile=web
dsh --profile "$profile" --dump-config
```

In the `mcp-intelli-search` entry, find the package argument immediately after `--package`. Set `MCP_PACKAGE` to that entire argument in the same Bash session. For example, if the entry says `@curio-data/mcp-intelli-search@0.25.2`, enter `MCP_PACKAGE='@curio-data/mcp-intelli-search@0.25.2'`. Use the version in the profile, not the example version. Keep this terminal open: both the check and credential-file setup use that selection. Without the pin, `npx` could run a different server.

Run the configuration check with the same `XDG_CONFIG_HOME` as the profile. It needs no key and makes no model call. If the profile overrides `cwd`, run the check from that directory; `--workspace` would bypass the check that rejects a home or filesystem-root launch directory. If the profile passes `--config`, add that option and the same file path to the command.

```bash
npx -y --package "${MCP_PACKAGE:?Set MCP_PACKAGE from the profile row}" \
  mcp-intelli-search --host dsh --check-config
```

A valid configuration prints one of two lines and exits with status `0`:

- `Configuration is valid.` when a configuration file loads, whether selected explicitly or found at the per-user location.
- `Configuration is valid (built-in DeepSeek Harness defaults; no per-user file found).` when no file was selected explicitly and no per-user file exists.

An invalid server configuration produces a diagnostic and exit status `1`. If `npx` fails to start the server, the check has not run. Stop here if the aim is to validate the profile and server configuration. Neither success message tests the key, account credit or model access.

## Credentials

Choose where the server gets its OpenRouter key:

- **Harness environment.** Use this route for a key supplied when the profile starts. A nonempty environment value takes precedence over the file. Restart the profile after changing the value.
- **Credential file.** Use this route for a key stored outside the project. Setup replaces the contents of the selected key file, which Codex shares by default. Check which hosts use the file before overwriting it. When no environment key takes precedence, the server rereads the credential file on every call; replacing its contents does not require a restart.

A key saved on the harness model-settings page does not reach this server. Without a key from either route, the tools can appear, but a lookup returns a `CONFIGURATION` error. The default environment variable is `OPENROUTER_API_KEY`. The examples below use that name. If `providers.openrouter.apiKeyEnv` selects a different variable, explicitly forward that variable in the server entry's `env` and check its value in the launch environment when diagnosing precedence.

**Environment Route.** The bridge row forwards `OPENROUTER_API_KEY` from the harness environment layer, which takes the first value it finds in the environment that launches the harness, then a `.env` file in the launch directory, then `$DSH_HOME/.env`. The harness reads these once at launch, so restart the profile after changing a key. An empty definition in a higher layer masks a value below it. The server treats the forwarded empty value as absent and checks the credential file instead. To keep the key in the harness-home file, create the file with user-only permissions before entering the key:

```bash
(umask 077; touch "${DSH_HOME:-$HOME/.dsh}/.env") && chmod 600 "${DSH_HOME:-$HOME/.dsh}/.env"
```

After the command succeeds, open the file in an editor, so the key stays out of shell history, and put `OPENROUTER_API_KEY=` followed by the key on its own line, replacing any earlier definition.

**Credential-File Route.** In the Bash session used for the [profile and configuration check](#verification), run the block below. The server's `setup` command reads the key from standard input and refuses a terminal as its input. Setup writes to the key file selected by the **shared per-user configuration**, not by a profile's explicit `--config`. If that profile already selects a different `apiKeyFile`, update its private file instead of running this block. To switch the profile to the shared key deliberately, set `providers.openrouter.apiKeyFile` in its configuration to the credential path printed by setup and restart the profile. See [MCP configuration](MCP.md#configuration).

```bash
(
  set +x
  set +a
  unset key || exit 1
  IFS= read -r -s -p 'OpenRouter API key: ' key || exit 1
  printf '\n'
  printf '%s\n' "$key" | \
    npx -y --package "${MCP_PACKAGE:?Set MCP_PACKAGE from the profile row}" \
    mcp-intelli-search setup
)
```

Paste and run the whole block. Wait for the `OpenRouter API key:` prompt before entering the key; input is hidden. The parentheses run the commands in a subshell with tracing and automatic export turned off. Setup receives the key on standard input, and the calling shell's variables remain unchanged. Confirm that setup prints `Setup complete.` followed by the configuration and credential paths. Setup's precedence warning checks the shell's `OPENROUTER_API_KEY`, not a custom variable selected by the profile.

Setup creates `${XDG_CONFIG_HOME:-$HOME/.config}/mcp-intelli-search/config.json` with the default models when it is absent, adds a missing `apiKeyFile` selection to an existing file and keeps existing model and tuning selections. It writes the key to `openrouter.key` beside that file. When the file already names a custom `apiKeyFile`, setup writes the key to that path and leaves the configuration file unchanged. Only an absolute `XDG_CONFIG_HOME` is honoured; an unset or relative value means `$HOME/.config`. Run setup with the same `XDG_CONFIG_HOME` as the harness, so both use one directory.

The credential file must be a regular file, owned by the current user, with no group or other access; setup creates it that way. To use it instead of an environment key, remove the selected key variable wherever it is set in the three environment layers and restart the profile.

## First Lookup

For this interactive check, use a profile with a working chat model. Its credentials and any charges for the chat turn are separate from the server's OpenRouter key and lookup charge. With the server key in place, start the interactive profile from the project directory, or restart it if it is running:

```bash
profile=web
dsh --profile "$profile"
```

If the interface shows a tool list, check for the four `mcp__intelli__*` tools. They can appear before provider access is verified.

**Inference Check (Billed).** Ask: “Use `mcp__intelli__intelli_search` to find the current TypeScript release and cite the official source.” Confirm that `mcp__intelli__intelli_search` itself completed and returned an answer with sources. A reply from another search tool does not verify this connection. A tool list alone does not show provider access, and a quick search does not exercise page fetching, extraction or collation.

To check the full pipeline as a separate billed operation, ask: “Use `mcp__intelli__intelli_research` with `maxUrls` 3 to compare the two most recent Node.js long-term support releases.” Look for a synthesis, its source inventory and a new report at the path returned for this run. If structured results are visible, confirm `outcome: "completed"` as well. A failure report or an earlier report preserved in the same folder does not verify this run. See [Failed Sources and Missing Reports](RESEARCH-RESULTS.md#extraction-diagnostics).

<a id="removal"></a>
## Upgrade, Restart and Removal

An unmodified bundle starts one pinned MCP server version. If the profile overrides the launch command, check its package version separately after an update. For a bundle installed by name, the Web **Plugins** page documents **Versions** and **Update** controls; restart the profile after updating. That route follows the harness's documentation and has not been exercised in this project's checks. From the command line, remove the bundle and add it again, then restart the profile:

```bash
profile=web
dsh plugin --profile "$profile" remove @curio-data/dsh-intelli-search
dsh plugin --profile "$profile" add @curio-data/dsh-intelli-search
dsh --profile "$profile"
```

Removal and reinstallation are verified; an update between two published versions by either route is not. A row override that sets `cwd` (see [Workspace](#workspace)) keeps launching the server version written in it until the override is edited.

Restart the profile from the project directory after installing, updating or removing the bundle, after changing a key in an environment layer and after editing a configuration file the server has already loaded. The harness composes bundle rows and reads environment files at launch, and the server keeps a loaded configuration for its lifetime.

If the profile has a custom `mcp-intelli-search` override in `cordis.patch.yml`, remove that override as part of retiring the bundle. Then remove the bundle and inspect the resulting profile:

```bash
profile=web
dsh plugin --profile "$profile" remove @curio-data/dsh-intelli-search
dsh --profile "$profile" --dump-config
```

Check that the dump no longer lists the rows `mcp-intelli-search` and `intelli-search-skill`. Restart the profile to stop a server that is still running. Removal deletes no data: the per-user configuration and stored key under `${XDG_CONFIG_HOME:-$HOME/.config}/mcp-intelli-search/`, any `OPENROUTER_API_KEY` line in a `.env` file, each project's `.search/` cache and the `npx` cache remain until deleted separately. The per-user directory is shared with the Codex launcher. Removing the bundle is not a way to revoke a shared credential.

<a id="workspace-and-cache"></a>
## Workspace

The server uses the harness working directory as its workspace and writes the research cache, `.search/` by default, below it. Start the harness from the project directory: changing directory later in the session does not move the cache. A home or filesystem-root working directory is rejected, by each tool call with an actionable `WORKSPACE` error and by the configuration check, instead of creating one cache shared across projects. The four tools still appear.

For a fixed project root, override the row with id `mcp-intelli-search` in the profile's `cordis.patch.yml` under `$DSH_HOME/profiles/`, and set `cwd` to the absolute project path. Every session of that profile then caches in that directory, wherever the harness starts. The override replaces the row's entire `config`: copy its other `config` fields from the `--dump-config` output, keep the `OPENROUTER_API_KEY` expression exactly as shown there, and update the pinned server version after each bundle update. The home and filesystem-root rejection still applies to the `cwd` value.

## Configuration

With no per-user configuration file, the server uses built-in defaults: OpenRouter for every role, `perplexity/sonar` for search, `minimax/minimax-m3` for extraction and collation, and the shared tuning defaults, including a default budget of ten search-result pages per query (`defaultUrls`) and a cap of 20 per query (`maxUrls`). The defaults need no file.

The per-user file is `${XDG_CONFIG_HOME:-$HOME/.config}/mcp-intelli-search/config.json`, shared with the Codex launcher. It is strict: only `providers`, `models` and an optional `tuning` object are accepted, all three model roles are required, and unknown keys, wrong types and out-of-range values are rejected rather than ignored. `defaultUrls` must not exceed `maxUrls`, and search needs a Sonar model unless the `searchWebSearch` tool is enabled. A file without `apiKeyFile` still uses the default credential path when loaded from the implicit per-user location. An explicit `--config` does not add that fallback. Custom models must appear in OpenRouter's catalogue with the capabilities their role needs, and be available to the account.

The following example keeps the default models but changes the page limits. With these settings each research query selects up to five search-result pages unless the request sets `maxUrls`, and never more than eight. The cap applies to each query separately: a two-query batch can select up to 16 pages in total. A quick search lists up to five sources, plus any further source the answer cites by number. [Configuration](MCP.md#configuration) and [Tuning](MCP.md#tuning) in the standalone server guide list every key and its accepted values.

```json
{
  "providers": {
    "openrouter": {
      "apiKeyEnv": "OPENROUTER_API_KEY"
    }
  },
  "models": {
    "search": {
      "provider": "openrouter",
      "model": "perplexity/sonar"
    },
    "extract": {
      "provider": "openrouter",
      "model": "minimax/minimax-m3"
    },
    "collate": {
      "provider": "openrouter",
      "model": "minimax/minimax-m3"
    }
  },
  "tuning": {
    "defaultUrls": 5,
    "maxUrls": 8
  }
}
```

Validate the file with the configuration check before restarting. The server reads the file when it starts:

- With no file at start-up, the built-in defaults stay in force until the profile restarts. Restart after creating the file.
- A file that exists but fails validation does not stop the server. Each tool call returns a `CONFIGURATION` error naming the file and reads it again, until a call finds it valid. A file selected with `--config` in a row override behaves the same way while it is missing.
- Once a file loads, its selections stay fixed until the profile restarts. Restart after every later edit.

<a id="tools-and-timeouts"></a>
## Timeouts

The harness ends a tool call after ten minutes (`toolCallTimeoutMs: 600000`). All questions in a batch share that deadline. Raising `llmTimeoutMs` gives a model attempt more time; it never extends the bridge limit.

Inside the server, the default output-budget retry schedule allows 120, 240 and 480 seconds for successive attempts. On one page that can total 14 minutes before transport retries; a model's output limit can stop the schedule earlier. See [Output-Budget Retry](ARCHITECTURE.md#output-budget-retry) for the calculation.

Server startup and tool discovery use a separate bridge request timeout, 60 seconds on `0.2.2-rc.1`. A slow first `npx` download can exceed it and leave the profile without the four tools on its first start.

If the host ends the call at its deadline, reduce the work before retrying:

- Ask for fewer pages, for example `maxUrls` 3 in the request, or set lower `defaultUrls` and `maxUrls` in the per-user configuration.
- Put fewer questions in one batch, or fewer pages in each entry: a batch is one tool call, so all its entries share the limit.
- Set `outputBudgetRetries` to `0`, and lower `llmRetryAttempts`, when the limit is reached repeatedly.
- Use a quick search when a cited answer is enough.

A longer bridge limit needs a row override setting `toolCallTimeoutMs`, with the same version upkeep as a `cwd` override.

## Troubleshooting

| Symptom | Cause | Remedy |
|---|---|---|
| The four `mcp__intelli__*` tools are absent | The profile may lack the bridge row, or the server may have failed to start or list its tools. The bundle sets `failOnStartupError: false`, so the harness logs the failure and keeps running. Common causes: the bundle is in another profile; `node` or `npx` is missing or older than the floor; no network on the first start; or the first download outlasted the 60-second discovery timeout | Confirm both bundle rows with `--dump-config` for the profile in use. Run the configuration check with the row's pinned package and workspace, then restart the profile. If the tools are still absent, read the harness log for the `mcp-intelli-search` row |
| `WORKSPACE` error naming the home or filesystem root | The harness started in the home directory or `/` | Restart the profile from the project directory, or set `cwd` in a row override |
| `CONFIGURATION` error naming `config.json` | The per-user file is invalid JSON or fails validation | Run the configuration check, correct the file and call again; the server reads it again on each call until it loads |
| Edits to `config.json` have no effect | The file had already loaded, or it was created after the profile started | Restart the profile |
| `CONFIGURATION` error for a missing key | The configured key variable did not supply a nonempty value and no usable key was found at the selected credential path | Supply the key through either route; restart after an environment change |
| `CONFIGURATION` error about the credential file | The file is linked, owned by another user, or readable by group or others | For a regular, unlinked file owned by the current user, `chmod 600` fixes excess permissions. For a linked file or a different owner, select a private, unlinked file owned by the current user |
| Setup stops with `Setup requires the key on standard input` | Setup was run with the terminal as input | Use the setup pipeline |
| A stored key is not used | A nonempty environment key takes precedence, or setup and the harness used different `XDG_CONFIG_HOME` values | Check which variable and file the server selects. To use the file, remove the selected variable from the environment layers and restart. Match the harness's `XDG_CONFIG_HOME` before changing a shared key |
| A research call fails near the ten-minute mark | Elapsed time alone does not identify the cause | Check whether the harness reported a tool-call timeout. If it did, request fewer pages or split the batch before retrying. Increasing `llmTimeoutMs` does not extend the [bridge deadline](#timeouts). Otherwise, follow the error the call returned |
| `PROVIDER` error | Authentication, model access, account credit or connectivity failed; the category alone does not identify a rejected key | Check the account, model access and connection before replacing a key. If a replacement is needed, follow the [credential route in use](#credentials): use setup for the shared file, update the selected private file for a separate configuration, or restart after changing an environment key |
| Preflight names a model role or capability | A configured model is not in OpenRouter's catalogue or lacks a capability its role needs | Correct the model in `config.json` and restart |
| Repeated `429` retries | Provider rate limits | Space new extraction calls with `minRequestIntervalMs`; reduce `extractionConcurrency` for single queries or `batchExtractionConcurrency` for batches. Restart after changing `tuning`. These settings do not pace every provider request |
| The `intelli-search` skill differs in one project | On `0.2.2-rc.1`, a project skill with the same name outranks the bundle's registration; a user-level skill does not | Rename or remove the project skill |

The [standalone server's troubleshooting reference](MCP.md#timeouts-and-troubleshooting) gives the full list of diagnostics.

## Charges, Cache and Privacy

**Charges.** Search and research incur charges on the configured OpenRouter account when they reach inference. At the recorded September 2026 prices, a ten-page run with the default models was estimated at ≈$0.09. A smaller page budget limits extraction work, not the price of an individual call. Each batch entry has its own budget, and retries can add charges. See [Cost](ARCHITECTURE.md#cost-estimate).

**Cache.** When research saves an entry, its folder is named by the Coordinated Universal Time (UTC) date, a stem of the query and a short hash:

```text
.search/
├── 2026-11-23-node-lts-releases-3f7a2c/
│   ├── report.md        # Synthesis and source inventory
│   ├── query.txt        # The query as sent
│   ├── meta.json        # Local telemetry sidecar
│   ├── extractions/     # Successful, nonempty extractions
│   └── sources/         # Page representations collected by the engine
├── 2026-11-23-batch-node-lts-releases-9c1e04/
│   ├── manifest.json    # Batch queries, outcomes and member folders
│   └── batch-meta.json  # Local batch telemetry, when enabled
└── .index.json          # Index of cached reports
```

To retain a single report, copy its entire run folder before repeating the query. Before repeating a batch or any member query, copy **both the batch folder and the member folders** listed in `manifest.json`. The batch folder holds the manifest and, for a saved expansion merge, the combined report. The member folders hold the evidence. If a member has already been refreshed, identify the matching run before using an archived copy. Copy while no refresh is writing to those folders, and read the named files in the copy, not at their original paths. See [Same-Day Repeats of Batch Members](RESEARCH-RESULTS.md#same-day-repeats-of-batch-members).

A successful repeat on the same UTC date tries to move earlier files to a numbered sibling, `.1` then `.2`. If the move fails, the new run can overwrite the earlier files. Supplementary documentation downloads stay in the live folder even when the move succeeds.

**Privacy.** The cache keeps the query, report and fetched page text in the project. This can include confidential material. The page files contain the representations the engine collected, not untouched copies of the original sites. Exclude `.search/` from version control when its content must not be shared. Queries and page content go to OpenRouter and the selected model providers. The server fetches pages from the machine it runs on, and fetched addresses are not restricted to public ones. See [Filesystem and Privacy Boundaries](MCP.md#filesystem-and-privacy-boundaries).

**Telemetry.** `meta.json` is local telemetry, which the server never transmits: it records the query, per-stage outcomes and timings and, for batch entries, the fetched URLs. Setting `"disableTelemetry": true` in `tuning` stops `meta.json` and `batch-meta.json`; reports, extractions, sources, batch manifests and the index are still written, because they are the cache itself.

## Evidence and Limits

Every check below ran on Linux in an isolated profile created from the harness's headless template. Each is a separate class of evidence; none stands in for another.

- **Local bundle, credential-free:** a locally generated bundle installed, composed both rows, registered the four tools and the skill, rejected home and filesystem-root workspaces, delivered a dummy key, and was removed and reinstalled on `dsh` `0.2.2-rc.1` and `0.2.2-rc.5`, without a provider call.
- **Pre-bootstrap launcher:** before the bundle was public, the packed 0.25.0 bundle started the public 0.25.0 MCP server on `0.2.2-rc.1`, discovered the four tools, loaded the skill and passed the configuration check.
- **Public installation by name:** the public 0.25.0 bundle and the [two subsequent patches](COMPATIBILITY.md#published-readme-patches-2026-11-23) were checked on `0.2.2-rc.1` for tool and skill discovery, configuration, removal and reinstallation without a model call.
- **Credentialed research:** with a local bundle on `0.2.2-rc.1` only, one quick search and one three-page research call completed using the environment key. A second quick search completed using the credential file.

Other versions in the declared range `>=0.2.2-rc.1 <0.3.0`, the shipped `web` profile, the Web **Add plugin**, **Versions** and **Update** routes, and macOS and Windows hosts are untested. The [compatibility record](COMPATIBILITY.md#deepseek-harness-evidence-and-limits) gives dates and details, including [public installation by name](COMPATIBILITY.md#public-dsh-profile-installation-2026-11-22).

## Further Documentation

The following guides cover the shared engine and its other hosts:

- [Three Packages, One Engine](../README.md#three-packages-one-engine): how the standalone server and the two host-specific packages fit together.
- [Usage examples](USAGE.md#usage-examples): questions to ask in chat, including requests for separate answers or a combined report.
- [Configuration](MCP.md#configuration) and [Tuning](MCP.md#tuning) for every key, model constraint and accepted range.
- [Timeouts and Troubleshooting](MCP.md#timeouts-and-troubleshooting) for every diagnostic.
- [Cost](ARCHITECTURE.md#cost-estimate), [Cache Structure](RESEARCH-RESULTS.md#cache-structure) and [Filesystem and Privacy Boundaries](MCP.md#filesystem-and-privacy-boundaries).
- [Compatibility record](COMPATIBILITY.md#deepseek-harness-evidence-and-limits) and [Changelog](../CHANGELOG.md).
- [Installed skill](../plugins/dsh/skills/intelli-search/SKILL.md), the agent-facing guidance this bundle registers.
