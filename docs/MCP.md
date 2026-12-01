# MCP Server

`@curio-data/mcp-intelli-search` serves four research tools over the Model Context Protocol (MCP) using standard input/output (stdio). Choose one registration route for the agent session. Enabling both the plugin and a direct registration exposes duplicate tools.

## Registration Routes

| Route | When to Use It |
|---|---|
| [Codex plugin](#codex) | Use the project working directory and built-in model defaults. Store the key through standard-input setup. |
| [Claude Code plugin](#claude-code-plugin) | Install the server and research skill together. Supply the key through the plugin option and save the server configuration in the plugin data directory. |
| [Claude Code direct registration](#claude-code) | Register the server for one project without the plugin. Select the workspace and configuration explicitly and supply the key in the launch environment. |
| [Generic stdio host](#generic-mcp-host) | Adapt the registration to another host's format, with explicit configuration and workspace paths. |

DeepSeek Harness uses a separate [profile bundle](DSH.md).

## MCP Prerequisites

- [_Node.js_](https://nodejs.org/) 22 or later for the standalone package, with `node` and `npx` on `PATH`. The [DeepSeek Harness](DSH.md#installation) bundle follows that host's own floor, Node.js 24.9 or later.
- The chosen host installed. Only the two Claude Code routes require [_Claude Code_](https://code.claude.com/docs/en/overview).
- An [OpenRouter API key](https://openrouter.ai/keys) with credit for inference. One key covers all three model roles; charges are separate from the host subscription.
- An existing project folder for the server's research cache. To inspect the saved evidence, the host must also be able to read the returned paths. Queries and selected page content go to the configured provider; disabling telemetry does not disable that traffic or the research cache.

Generic registration requires an explicit JavaScript Object Notation (JSON) configuration and absolute workspace path. The Codex and DeepSeek Harness launchers use the host working directory and built-in model defaults when no per-user configuration exists. The server reads no host credential stores, `Pi` settings or discovered project configuration. Native fetch assets are verified on _Linux_ x86-64; _macOS_ and _Windows_ are not verified. See [Compatibility](#mcp-server-compatibility) for the recorded scope.

## Claude Code

Run the following steps from the project folder in a [_Bash_](https://www.gnu.org/software/bash/) shell. Direct registration is private to the operator and active only in that folder.

### Create the Configuration

Save this as `.intelli-search.json` in the project folder:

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
  }
}
```

These are explicit model selections, not inherited defaults. The configuration contains the credential variable's name, not the key itself. The cache lands in the project folder's `.search/` directory.

### Supply the API Key

Enter the key at the hidden prompt in the Bash session that will launch the host. Disable command tracing first. If the prompt is interrupted, repeat this step before proceeding:

```bash
set +x
if IFS= read -r -s -p 'OpenRouter API key: ' OPENROUTER_API_KEY; then
  export OPENROUTER_API_KEY
else
  unset OPENROUTER_API_KEY
fi
printf '\n'
```

The export lasts for this shell session. Launch Claude Code from this shell so its server inherits the key. Repeat this step in a new shell, or use a secret manager to supply the variable. After changing an environment key, restart Claude Code from the shell that holds the replacement. A separately configured key file follows different [reload rules](#configuration).

### Register the Server

```bash
claude mcp add intelli_search --scope local \
  -e "INTELLI_SEARCH_CONFIG=$PWD/.intelli-search.json" \
  -e "INTELLI_SEARCH_WORKSPACE=$PWD" \
  -- npx -y --package @curio-data/mcp-intelli-search \
  mcp-intelli-search
```

`npx` downloads the package on first use; no separate package installation is required. Append `@<version>` to the package name to pin a release. The command records absolute paths for this folder. Replace `--scope local` with `--scope project` only to share registration through `.mcp.json`; project-scoped servers require approval, and those paths must exist on each operator's machine. Never put the API key in that file.

### Verify the Connection

Validate the configuration and workspace using the same server package as the registration. The unpinned examples name the same package but can resolve different releases. To check the exact version the host launches, pin the same version in both commands:

```bash
npx -y --package @curio-data/mcp-intelli-search \
  mcp-intelli-search \
  --config "$PWD/.intelli-search.json" \
  --workspace "$PWD" \
  --check-config
```

A successful check prints `Configuration is valid.` and exits with status `0`. This check requires no credentials and performs no inference; it does not test model access.

Check the registered server, then start a session from the same shell:

```bash
claude mcp list
claude
```

Confirm `intelli_search` shows as connected. In the session, run `/mcp` to inspect its four tools: `intelli_search`, `intelli_extract`, `intelli_collate` and `intelli_research`. To test inference, ask: “Use intelli_search to find the current TypeScript release and cite the official source.” This call incurs OpenRouter charges. Confirm the host ran this server's search tool and that its result contained sources. A plausible answer from the host without that tool call does not check the server.

### Customise the Server

Change the model selections in `.intelli-search.json`, or add an optional `tuning` object alongside `providers` and `models`. For example, `"tuning": { "defaultUrls": 6, "maxUrls": 6 }` limits research to six pages. Restart the host after changes. See [Configuration](#configuration) and [Tuning](#tuning) for the full reference.

<a id="route-b-claude-code-plugin"></a>
## Claude Code Plugin

The [Claude Code plugin](https://code.claude.com/docs/en/plugins) bundles the server registration and an agent-facing research skill. Use it instead of direct registration:

```bash
claude plugin marketplace add Curio-Data/pi-intelli-search
claude plugin install intelli-search@curio-data-plugins
```

Set the required `openrouter_api_key` option through `/plugin` → Installed → `intelli-search` → Configure. Claude Code stores it in its credential store and withholds the server until it is set. Unlike direct registration, this plugin ignores an exported `OPENROUTER_API_KEY`: the plugin option supplies that variable.

Create the plugin data directory:

```bash
mkdir -p "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/plugins/data/intelli-search-curio-data-plugins"
```

Save the same [minimal configuration](#create-the-configuration) as `config.json` in that directory. It persists across plugin updates but is removed on uninstall. The launcher uses the opened project as its workspace, so each project's cache stays in its own `.search/` directory.

Restart Claude Code, then run `claude mcp list` and confirm `plugin:intelli-search:intelli_search` shows as connected. The launcher downloads a pinned package through `npx` on first start. Run `/intelli-search:intelli-search` for the skill with this host's paths substituted. Do not use `claude plugin install --config openrouter_api_key=...`: that exposes the key in process arguments. Then request a quick search through the server and confirm a model-visible answer with sources; connection alone does not verify inference. The installed `intelli-search` skill includes shell-based credential setup and troubleshooting; the [compatibility matrix](COMPATIBILITY.md#host-plugins) records tested host versions.

<a id="route-c-codex-plugin"></a>
## Codex

The [Codex plugin](https://developers.openai.com/codex/plugins) installs from the same repository marketplace:

```bash
codex plugin marketplace add Curio-Data/pi-intelli-search
codex plugin add intelli-search --marketplace curio-data-plugins
```

After installation, open Bash in the project folder. Results are saved in that project, but the key is stored in a private per-user file. Setup replaces the contents of the selected key file; another host, including DeepSeek Harness, will use the replacement if it selects the same file. Enter the key at the hidden prompt to send it through standard input:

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

Setup creates `mcp-intelli-search/config.json` under an absolute `XDG_CONFIG_HOME`, or under `$HOME/.config` when the variable is unset or relative. It preserves existing model and tuning selections and stores the key in a private `openrouter.key` beside the configuration, unless `apiKeyFile` already names another path. Check the printed credential path: replacing that key affects both Codex and DeepSeek Harness if they use the same file.

The next tool call reads a new or replacement key without a restart when the loaded configuration selects that path. Restart after changing loaded configuration. An exported `OPENROUTER_API_KEY` remains an alternative and takes precedence over the file. When setup prints `Setup complete.`, run `codex` from the project directory.

The plugin starts with `--host codex`, uses the Codex working root as its workspace and needs no path or credential exports. Legacy `INTELLI_SEARCH_CONFIG` and `INTELLI_SEARCH_WORKSPACE` exports are ignored in this mode; explicit command-line selections remain available. A home or filesystem-root working directory produces an actionable `WORKSPACE` tool error instead of an accidental shared cache; restart Codex from the project or with `--cd <project>`. Its four tools appear even before setup. A missing key produces an actionable `CONFIGURATION` tool error rather than a server startup failure. Customise the per-user `config.json` to override the documented default models or tuning, then restart Codex.

In the session, ask: “Use intelli_search to find the current TypeScript release and cite the official source.” Confirm a successful MCP tool call and an answer with sources. `codex mcp list` alone does not start the server or prove inference. The `/mcp` status `Auth: Unsupported` is expected because this stdio server does not use the OAuth authorization framework; it does not describe the OpenRouter credential.

The installed `intelli-search` skill covers configuration and unattended tool approval; see the [compatibility matrix](COMPATIBILITY.md#host-plugins) for verified host behaviour.

<a id="route-a-direct-mcp-configuration"></a>
## Generic MCP Host

Any stdio host, including [_Open Code_](https://opencode.ai/docs/mcp-servers/), can register the server directly. Save the [minimal configuration](#create-the-configuration) to a readable file and adapt this registration JSON to the host's format:

```json
{
  "mcpServers": {
    "intelli_search": {
      "command": "npx",
      "args": [
        "-y",
        "--package",
        "@curio-data/mcp-intelli-search",
        "mcp-intelli-search"
      ],
      "env": {
        "INTELLI_SEARCH_CONFIG": "/absolute/config.json",
        "INTELLI_SEARCH_WORKSPACE": "/absolute/workspace"
      }
    }
  }
}
```

Replace both paths with existing absolute paths. Supply `OPENROUTER_API_KEY` through the host's secret mechanism or inherited environment, not committed configuration. Run the [configuration check](#verify-the-connection) with the same package version and absolute paths as the registration, then confirm the host connects and lists the four tools. To check provider access, make the [billed search below](#verification). To inspect a saved page, open the returned path with the host's file-reading tool.

MCP hosts qualify tool names; use the names exposed by the host. The native `Pi` extension and the MCP server are independent installations; enabling both in one agent gives duplicate tool sets, which is not a supported configuration.

## MCP Server Reference

This reference applies to `@curio-data/mcp-intelli-search` only. Installation routes are under [MCP Server](#mcp-server).

### Requirements

- [_Node.js_](https://nodejs.org/) satisfying the `engines` range in the [standalone manifest](../packages/mcp/package.json).
- An existing absolute workspace directory and JSON configuration file for generic registration or direct runtime use. Codex and DeepSeek Harness modes use the launch directory and supply model defaults.
- A separately billed OpenRouter API key supplied through a named environment variable before constructing the runtime, or through `setup` and a user-only credential file. Environment changes require a runtime restart; each operation rereads the selected credential file, so a new or replacement key takes effect on the next operation.
- A platform supported by [_wreq-js_](https://github.com/sqdshguy/wreq-js), the browser-fingerprint fetch dependency. The installation gate exercises its native assets on the running platform; it does not establish support for other platforms.

The package neither reads host credential stores nor loads project configuration automatically. Codex and DeepSeek Harness modes share per-user configuration and credential paths. Native `Pi` settings, authentication, providers and defaults remain independent.

### Verification

The [installation example](#verify-the-connection) shows the configuration check, host connection check and first inference call in sequence. These establish different things:

| Check | What It Establishes |
|---|---|
| `mcp-intelli-search --check-config` with explicit configuration and workspace | The configuration loads and the workspace resolves to an existing directory. Does not scan cached files, read the credential or perform inference. |
| Host connection and tool listing | The server starts and completes the MCP connection. Does not establish provider access. |
| A successful `intelli_search` call with sources | Search inference works with the selected model and credential. Incurs provider charges; does not exercise the full research pipeline. |

For the billed check, ask the host to use this server's `intelli_search` tool to find the current TypeScript release and cite the official source. Confirm that the tool itself returned an answer with sources; an answer from the host without a tool call is not a pass. Use the same configuration and workspace as the registered server. If a project-scoped Claude Code server shows pending approval, open the host in that folder and approve it before checking again.

### Serving the Protocol

An invocation without `--check-config` validates the selected workspace, then serves the four canonical tools (`intelli_search`, `intelli_extract`, `intelli_collate`, `intelli_research`) over stdio until the input stream closes. An explicitly selected missing, unreadable or invalid configuration file does not prevent connection: each tool call returns an actionable `CONFIGURATION` error, and the server rereads the file on each call until it loads. Repair the file and call again. Once loaded, configuration remains fixed until restart. Generic registration rejects missing launcher arguments and invalid workspaces at startup; `--check-config` remains strict. Each host mode uses its working directory and built-in defaults when its per-user configuration is absent. Serving performs no inference at startup; credentials are only required when an operation runs.

- **Registration and Schemas.** Tool names and JSON input schemas mirror the native `Pi` tools verbatim; descriptions adapt the native guidance for protocol clients (host-neutral cache wording, embedded `focusPrompt` and breadth guidance), because the protocol offers no separate guidance channel. Invalid tool arguments are reported as tool errors (`isError` results), matching the software development kit (SDK) distinction between malformed protocol requests and invalid arguments.
- **Results.** Successful calls return the complete operation text both as text content and as `structuredContent.text`, alongside `outcome` and `details`. Hosts that prefer the structured representation receive the same answer, sources and cache suggestions. The duplication is intentional for host compatibility; a host that forwards both representations can consume extra context. Degraded research (`no-links`, `fetch-failed`, `extraction-failed`, `collate-failed`) remains a normal result. Execution failures return `isError` results tagged with the safe `StandaloneError` category rather than raw provider causes.
- **Queueing.** One operation runs at a time and up to eight further requests queue; requests beyond the bound settle immediately with a busy tool error. A queued request whose client cancels settles without starting its operation.
- **Progress and Cancellation.** When the client supplies a progress token, stage progress is forwarded as `notifications/progress` (percentage of one hundred). Client cancellation aborts the running operation through the shared model policy and stage boundaries.
- **Shutdown.** Closing standard input or receiving `SIGINT` or `SIGTERM` cancels queued and active operations as the server shuts down.
- **Framing.** The host reads protocol messages on standard output. Read standard error for diagnostics; the server redirects dependency console output there so it does not appear as a tool response.
- **Annotations.** `intelli_search` and `intelli_extract` are marked read-only; `intelli_collate` and `intelli_research` write cache files and carry `destructiveHint: true` because repeating a query replaces the canonical cache folder's contents (attempting to archive the previous set to a numbered sibling; archive failure falls back to in-place replacement). No tool claims idempotence. Operations use external services; inference and search charges apply to the configured provider account. Invalid calls and startup validation do not perform inference.

Startup diagnostics go to standard error. The SDK version range is declared in `package.json` (the lockfile pins the verified release); the protocol implementation is the official split server package verified in the repository handoff.

### Configuration

Select the configuration with `--config FILE` or `INTELLI_SEARCH_CONFIG`. Select the workspace with `--workspace ABSOLUTE_DIRECTORY` or `INTELLI_SEARCH_WORKSPACE`. Command-line values take precedence. Relative workspace paths are rejected; existing workspace symlinks are canonicalised. With `--host codex` or `--host dsh`, the server ignores those two environment path selections. It uses the working directory and the shared [per-user configuration](#codex) unless the command passes `--workspace` or `--config`.

The [minimal configuration](#create-the-configuration) explicitly selects OpenRouter for every role; add an optional `tuning` object (for example `"cacheDir": ".search"`) beside `providers` and `models`. Generic registration has no model defaults. Both host modes use `perplexity/sonar` for search and `minimax/minimax-m3` for extraction and collation when no per-user file exists.

Only `providers`, `models` and optional `tuning` are accepted at the top level. All three model roles are required in a configuration file. The provider object accepts `apiKeyEnv`, an environment-variable name rather than a key value, and optional `apiKeyFile`, an absolute path to a separately stored key. A nonempty environment value takes precedence; otherwise each operation reads the selected file. Setup writes the key with user-only permissions; each file read rejects symbolic links, hard links, other owners and group or world access on platforms with POSIX permissions. Setup manages the default per-user configuration. For a separately selected generic configuration, set `providers.openrouter.apiKeyFile` to the credential path printed by setup and restart after changing loaded configuration. The initial provider scope is OpenRouter at its fixed `https://openrouter.ai/api/v1` endpoint; custom endpoints, proxy settings, provider fallback and dynamic router model identifiers are not accepted.

Configuration loading does not require working credentials. Each operation validates its required model roles against OpenRouter's model catalogue before inference. Full research validates all three roles first. Validation checks exact identifiers, text input/output, advertised reasoning efforts when supplied, and tool support for an enabled search tool. Catalogue lookup is bounded and cancellable. It establishes advertised capabilities, not account credit, per-key model access or future provider availability; inference errors remain possible.

Search requires either `perplexity/sonar`, `perplexity/sonar-pro`, `perplexity/sonar-pro-search`, or an explicitly enabled `searchWebSearch` block with a chat model. Enabling `searchWebSearch` also requires the selected model to advertise `tools` support. Combining that block with a Sonar model that does not advertise tool support fails preflight; the adapter does not silently drop the configured tool. Search tools are model-decided; a valid response can still contain no usable links.

#### Tuning

Unspecified tuning comes from the canonical [shared defaults](../src/core/defaults.ts), also used by the native adapter. The table gives each default and its effect alongside standalone validation ranges. No provider or model selection is inherited from that module. Unknown keys, invalid types and out-of-range values are rejected rather than silently clamped.

| Setting | Default and Effect | Accepted Values |
|---|---|---|
| `defaultUrls` | `10`: fallback page budget and one-shot search source-list size (a cited higher-numbered entry can exceed it) | Integer from 1 to 100; must not exceed `maxUrls` |
| `maxUrls` | `20`: maximum candidate pages selected per query, including each batch entry | Integer from 1 to 100 |
| `extractMaxChars` | `400000`: per-page extraction input character limit (≈100,000 tokens) | Integer from 1 to 2,000,000 |
| `fetchTimeoutMs` | `20000`: timeout in milliseconds for a fetch request, not the whole fetch stage | Integer from 1 to 600,000 |
| `llmTimeoutMs` | `120000`: application timeout per model call in milliseconds | Integer from 1 to 600,000 |
| `fetchConcurrency` | `4`: pages fetched concurrently per query, not across the whole batch | Integer from 1 to 32 |
| `maxBatchEntries` | `10`: maximum queries per batch | Integer from 2 to 100 |
| `batchConcurrency` | `4`: maximum entries running at once | Integer from 1 to 32 |
| `batchExtractionConcurrency` | `8`: shared extraction slots across all entries, in place of `extractionConcurrency` | Integer from 1 to 32 |
| `extractionConcurrency` | `4`: simultaneous per-page extractions | Integer from 1 to 32 |
| `extractionMaxTokens` | `8000`: per-page output-token limit (includes hidden reasoning tokens) | Integer from 16 to 128,000 |
| `collationMaxTokens` | `8000`: initial synthesis output-token limit; research can make larger-budget retries | Integer from 16 to 128,000 |
| `outputBudgetRetries` | `2`: research retries at a doubled output cap for an empty capped extraction or any capped synthesis; `0` disables | Integer from 0 to 5 |
| `collationInputBudgetTokens` | `221000`: estimated token allowance for extractions and their headers in the collation request; in an expansion batch, a merge request above it is skipped before the model call | Integer from 10,000 to 1,000,000 |
| `collationSourceMaxTokens` | `32000`: ceiling on one extraction's text sent to collation | Integer from 256 to 128,000 |
| `llmRetryAttempts` | `3`: model-call attempts, including the first | Integer from 1 to 10 |
| `searchRetryAttempts` | `2`: search attempts after a valid response with no usable links, including the first | Integer from 1 to 10 |
| `retryBaseDelayMs` | `1500`: base exponential-backoff delay in milliseconds | Integer from 0 to 120,000; must not exceed `retryMaxDelayMs` |
| `retryMaxDelayMs` | `20000`: maximum backoff and Retry-After delay in milliseconds | Integer from 0 to 120,000 |
| `minRequestIntervalMs` | `0`: extraction-call spacing in milliseconds; zero disables pacing | Integer from 0 to 120,000 |
| `cacheDir` | `.search`: workspace-relative cache directory | Nonempty relative directory, without absolute paths, backslashes or traversal components |
| `browserFingerprint` | `chrome_145`: browser signature for fetching | `chrome_145`, the verified shared profile |
| `disableTelemetry` | `false`: write local telemetry, including batch entries' browsing history in `stages.fetch.urls`; `true` suppresses `meta.json` and `batch-meta.json`, not the cache or manifest | Boolean |
| `disableLlmsFullDiscovery` | `false`: probe for [supplementary documentation](RESEARCH-RESULTS.md#supplementary-documentation) after synthesis; `true` skips these downloads | Boolean |
| `searchWebSearch` | Disabled; engine `auto`, `maxResults: 8`, reasoning `minimal`. Enables the search server tool when configured | Validated block described below; replaces the entire shared default block |

For a constrained account, merge this fragment into the server configuration. It limits a batch to five entries, runs at most two entries at once and shares two extraction slots across them. `maxUrls` applies per entry in both modes.

```json
{
  "tuning": {
    "maxBatchEntries": 5,
    "batchConcurrency": 2,
    "batchExtractionConcurrency": 2,
    "extractionConcurrency": 2,
    "defaultUrls": 3,
    "maxUrls": 3
  }
}
```

`searchWebSearch` requires a boolean `enabled`. Optional fields are `engine` (`auto`, `native`, `exa`, `parallel`, `perplexity`, `firecrawl`), `maxResults` (1 to 25, capped at 20 for `perplexity`), `searchContextSize` (`low`, `medium`, `high`), `allowedDomains`, `excludedDomains`, and `reasoning` (`minimal`, `low`, `medium`, `high`). Domain lists contain hostnames, not URLs (uniform resource locators), and have at most 100 entries. The `perplexity` and `firecrawl` engines cannot combine nonempty allowed and excluded lists. Per-call domains also guide search; they are not a network allowlist for fetched pages.

**Retry Policy:** Every standalone model call, including one-shot search, extract and collate, receives configured retry and application-timeout defaults. The shared policy owns retries once; there is no underlying SDK retry loop. Retry-After delays are bounded by `retryMaxDelayMs`. Native one-shot policy remains unchanged.

**Provider Errors:** HTTP (Hypertext Transfer Protocol) errors and error-bearing successful responses, including `choices[].error`, preserve retry classification without exposing provider bodies or headers. The adapter treats a `402` with a valid Retry-After header as transient in-flight budget pressure. Ordinary credit exhaustion and permanent credential errors do not retry.

**Reasoning:** The adapter sends reasoning fields only when the catalogue advertises reasoning support; non-reasoning models receive neither effort nor exclusion fields.

**Output Budget:** If a page extraction reaches its limit without text, research can try again with a larger allowance; if there is text, research keeps it with a warning. A synthesis that reaches its limit can be retried even when it contains text. Only a response that passes reference validation can become the report. When called separately, `intelli_extract` and `intelli_collate` do not increase the allowance. They can still retry temporary transport failures at the same allowance. See [Extraction Diagnostics](RESEARCH-RESULTS.md#extraction-diagnostics) for recovery and the limits of these signals, and [Collation Input Budget](ARCHITECTURE.md#collation-input-budget) for trimming.

### Direct Engine Verification

From the repository root:

```bash
npm run build:all
npm run test:all
npm run test:mcp:install
```

The installation gate packs the artefact, installs production dependencies into an isolated directory and denies all ancestor dependency resolution in both module systems. It runs the installed executable's `--help` and `--version`, all four operations with synthetic inference, and actual page fetching against a loopback fixture through the installed native fetch assets. A raw protocol exchange against the installed server verifies initialisation, tool listing, invalid-argument rejection without inference and clean shutdown, and asserts that standard output carries only protocol frames. The deterministic installation gate uses no provider credentials and does not establish live MCP interoperability.

The recorded live scenario `test/e2e/11_mcp_stdio.sh` exercises a real research call through the MCP client of an isolated `Pi` profile. Its evidence is recorded separately in the [compatibility matrix](COMPATIBILITY.md), not supplied by the installation gate.

#### Experimental Runtime

The installed package can also be called directly from JavaScript. Unlike the tests above, the following example sends a real research request and incurs provider charges when run with a valid key:

```javascript
import {
  createRuntime,
  loadConfig,
} from "@curio-data/mcp-intelli-search/runtime";

const config = await loadConfig(
  "/absolute/path/config.json",
  "/absolute/path/workspace",
);
const runtime = await createRuntime(config);
const result = await runtime.execute("intelli_research", {
  query: "Research question",
  focusPrompt: "Specific facts and signatures to retain",
  maxUrls: 3,
});
console.log(result.text);
```

`execute()` also accepts `intelli_search`, `intelli_extract` and `intelli_collate`, with the canonical tool parameters. Its optional third argument supplies `signal` and `onProgress`. Results contain `text`, `details` and `outcome`; execution failures throw. Degraded research remains a result.

Use a nonempty query and a positive integer for `maxUrls`. The standalone server rejects unknown argument keys, unsupported extraction statuses, arrays with more than 100 entries and strings longer than 2,000,000 characters. Correct an invalid argument before retrying.

`mcp-intelli-search --help` and `--version` need no configuration. `--check-config` checks that the selected configuration loads and the workspace resolves to an existing directory, without credentials or inference, returning exit status 0 for valid configuration and 1 for invalid input. Neither starts a protocol connection. `loadConfig()` throws an exported `ConfigurationError` for file defects, with a `reason` of `missing`, `unreadable`, `invalid-json` or `invalid`; workspace failures remain separate. JSON syntax diagnostics include a location without echoing file contents. The runtime entrypoint is experimental and has no published TypeScript declaration contract. Execution failures expose a safe `StandaloneError.code`: `INVALID_ARGUMENTS`, `CONFIGURATION`, `WORKSPACE`, `PROVIDER`, `OPERATION` or `CANCELLED`. Cancellation uses the `AbortError` name. Raw provider causes are deliberately not retained. Some shared operations wrap provider exceptions, which become `OPERATION` errors; protocol mapping must not depend on exact diagnostic strings.

### Manual Extraction and Collation

Protocol and direct runtime callers use the same JSON arguments below. Both operations use billed inference and send supplied material to the configured provider. Collation also saves the report and extractions in the workspace; see [Filesystem and Privacy Boundaries](#filesystem-and-privacy-boundaries). First pass the question and page text to `intelli_extract`. This invented reference page illustrates the input; the address identifies the source and does not request a fetch.

```json
{
  "query": "What is the retry delay?",
  "url": "https://example.org/client",
  "title": "Client reference",
  "content": "Retry after 30 seconds.",
  "focusPrompt": "Keep the delay and its unit."
}
```

Then pass the same query to `intelli_collate`. Keep the original `url` and `title`. For a successful extraction, set `status: "success"` and copy `extraction`, `sourceType` and, when present, `truncated` from the extraction result's `details`. Direct runtime callers receive `result.details`; MCP protocol clients receive `structuredContent.details`. Do not copy the whole object: `currentness` is not a collation input. In this example the extraction returned text at its output limit:

```json
{
  "query": "What is the retry delay?",
  "extractions": [
    {
      "url": "https://example.org/client",
      "title": "Client reference",
      "extraction": "API reference: retry after 30 seconds.",
      "sourceType": "API reference",
      "status": "success",
      "truncated": true
    }
  ]
}
```

The report identifies this as caller-supplied evidence and flags the possible truncation. Pass `inferred: true` if the address was guessed from search text. To save the page alongside the extraction, supply its `url`, `title` and `content` in `fullPages`; these files are not additional synthesis evidence.

If another extraction fails, retain its original `url` and `title`. Include an empty `extraction`, an explicit `sourceType` such as `unknown`, `status: "failed"` and, if available, its `error`. Failed items describe coverage; synthesis requires at least one successful, nonempty extraction. For hosts exposing only result text, see the [native skill's text-only procedure](../skills/intelli-search/SKILL.md#complex-multi-angle-research-use-manual-orchestration).

### Filesystem and Privacy Boundaries

All cache paths returned by the standalone adapter are absolute and anchored to the selected workspace. Cache and staging content stay beneath the configured cache directory. Existing symlinks, dangling links and hardlinked files in cache ancestors or artefact subtrees are rejected before an operation; checks repeat after model preflight. Special filesystem entries and an oversized safety scan are rejected. The full scan runs at runtime construction and twice per operation, so its cost grows with cache size; queued requests wait behind that scan. If the scan exceeds 100,000 entries, select a smaller cache directory or archive old entries after stopping all processes using that cache. Same-query runs on the same Coordinated Universal Time (UTC) date refresh one cache directory. A completed refresh attempts to archive the prior artefacts to a numbered sibling; archive failure is logged and can lead to in-place replacement. A degraded repeat preserves prior successful output. Another UTC date produces a different directory.

These checks prevent pre-existing path escapes, not malicious concurrent filesystem replacement by another process with write access. Use a workspace controlled by the same trusted local operator. No operating-system sandbox or protection against hostile same-user mutation is claimed. Fetched URLs are not constrained to public addresses; the runtime is not a hosted service or an unrestricted remote execution endpoint.

To inspect a report from the host, open the absolute path returned by the tool. The saved files can contain queries, source text and model output. Disabling telemetry suppresses the diagnostic sidecars, not those files or the data sent to the provider. Keep secrets out of queries and supplied page text. The adapter does not add the provider credential to model prompts or cache metadata.

Read standard error for server diagnostics. Provider error bodies and headers are not forwarded in tool errors, and the server suppresses known dependency messages that could otherwise print page content.

### Timeouts and Troubleshooting

A full research call runs a search stage, up to `maxUrls` dual fetches, up to `maxUrls` extractions, a collation and an optional cache suggestion. Retries can add model calls. Progress notifications are not a guarantee against a host's total request deadline.

**Host Deadline:** If the host ends the whole call, request fewer pages or split the batch. All questions in a batch share the same deadline. For repeated overruns, reduce `outputBudgetRetries` or `llmRetryAttempts`, or change the host's deadline if it allows that. Increasing the server's `llmTimeoutMs` cannot extend the host deadline. See [Retries When a Model Reaches Its Output Limit](ARCHITECTURE.md#output-budget-retry) for how individual attempts consume time.

**Model-Call Timeout:** Raise `llmTimeoutMs` only when the adapter's model-call timer expires and the host allows the longer duration. Client cancellation still aborts the running operation through the shared policy and stage boundaries; a cancelled queued request settles without starting.

If the host lists no tools, inspect the server's standard-error log first. If a tool returned an error, the host has already reached the server: follow the returned diagnostic rather than repeating installation.

| Symptom | Cause and Remedy |
|---|---|
| `Explicit --config and --workspace are required` | The server started without both selections. Supply `--config`/`--workspace` or the `INTELLI_SEARCH_CONFIG`/`INTELLI_SEARCH_WORKSPACE` environment variables, then restart the host. |
| `workspace must be an explicit absolute directory` | The workspace selection is relative or a host placeholder was not expanded. Use a literal absolute path; on hosts with placeholder expansion, verify the expansion on the installed host version. |
| `Configuration file not found`, `not readable`, `empty` or `not valid JSON` | The selected file is missing or defective. The error names its absolute path; JSON syntax errors include a location without showing file contents. `--check-config` reports the error and exits 1. While serving, repair the file and call again. |
| Configuration rejected with an unknown-key or range error | The loader is strict: unknown keys, invalid types and out-of-range values fail validation. Correct the configuration and call again if it has not yet loaded. The [Tuning](#tuning) table lists accepted keys and ranges. |
| Tools never appear in the host | Check absent launcher arguments, an unusable workspace or an unsafe cache. Read the host's MCP server logs for the standard-error diagnostic. Claude Code can cache a startup failure from an older server: try `/mcp` reconnect, then restart ([evidence and limits](COMPATIBILITY.md#claude-code-evidence-and-limits)). A connected server still needs a successful tool call to verify inference. |
| `CONFIGURATION` persists after the file is repaired | A file that has not yet loaded is reread on the next call; once loaded, configuration changes require a restart. |
| Diagnostic names a missing credential environment variable | Supply the named variable before host launch. Codex and DeepSeek Harness users can instead run the setup command for [Codex](#codex) or [DeepSeek Harness](DSH.md#credentials) with the key on standard input. For a separately selected configuration, set `providers.openrouter.apiKeyFile` to the printed credential path. Environment or loaded-configuration changes require restart; file credentials are reread on each call. |
| Catalogue preflight names a model role or capability | Correct the model identifier or required capabilities using [Configuration](#configuration). Read the diagnostic; catalogue lookup failures are not proof of invalid credentials. Restart after changing loaded model selections. |
| `PROVIDER` reports authentication, access, credit or transport failure | Follow the specific diagnostic: check credentials, model access, account credit or connectivity. Restart after changing an environment credential. For the default per-user configuration shared by Codex and DeepSeek Harness, replace a stored key with `setup` and call again. For a separately selected configuration, replace the file named by `providers.openrouter.apiKeyFile`, or select setup's printed path and restart. The category alone does not identify a rejected key. |
| Repeated `429` retries | To reduce simultaneous page extractions, lower `extractionConcurrency` for single queries or `batchExtractionConcurrency` for a batch. `minRequestIntervalMs: 3000` spaces new extraction calls three seconds apart; it does not pace searches, synthesis, transport retries or separate runs. Use the limits observed on the account. |
| Cache paths unreadable from the host | Check whether the host's file-reading tool can open the returned absolute path. A remote or sandboxed host needs access to that workspace at that path. |

## MCP Server Compatibility

- Direct stdio registration serves MCP-compatible hosts; repository plugin routes serve Claude Code and Codex, and the [DeepSeek Harness](DSH.md#installation) bundle launches the same server from a named profile. Recorded live research clients include `Pi`, Claude Code, Codex and DeepSeek Harness.
- The runtime must satisfy the Node.js `engines` range in the [standalone manifest](../packages/mcp/package.json). The server uses the [`@modelcontextprotocol/server` SDK](https://github.com/modelcontextprotocol/typescript-sdk), with its dependency range declared in that manifest and the verified release pinned in [package-lock.json](../package-lock.json).
- Standalone fetch assets are verified on _Linux_ x86-64 only; _macOS_ and _Windows_ are not verified.
- For DeepSeek Harness, the [host checks](COMPATIBILITY.md#deepseek-harness-evidence-and-limits) distinguish credentialed local-bundle research from a packed launcher starting the public server. The [public by-name installation](COMPATIBILITY.md#public-dsh-profile-installation-2026-11-22) and [subsequent patch checks](COMPATIBILITY.md#published-readme-patches-2026-11-23) exercised installation and discovery without inference.

For the standalone MCP server and host plugins, including exact tested versions of _Claude Code_, _Codex_, DeepSeek Harness, Node.js and the MCP SDK, see [Compatibility](COMPATIBILITY.md).

After the first lookup, [use the research tools](USAGE.md) or [inspect a saved report](RESEARCH-RESULTS.md).
