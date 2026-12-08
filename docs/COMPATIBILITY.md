# Compatibility Matrix

Find the host and installation route in the table below. A **local candidate** is a build tested before publication. A **registry check** uses the published package. Where a host installed a public package but the research test used a local build, the two checks have separate rows.

| Host and Version | Package and Installation Route | What Passed | Limits and Untested Cases | Record |
|---|---|---|---|---|
| `Pi` 0.86.0 (minimum) | Native extension, local 0.17.0 candidate | Research completed and recovered citations without the newer provider stream hook. | One floor-host scenario, not every setting or a registry install. | [8 October suite](#floor-modernisation-verification) |
| `Pi` 1.6.0 | Native extension and standalone Model Context Protocol (MCP) server, local 0.25.0 candidates | The full 18-scenario suite passed twice, including native research and research through `Pi`'s MCP client. The floor scenario used 0.86.0. | Installation from the public registry. | [22 November suite](#0250-candidate-verification-2026-11-22) |
| `Pi` 1.7.0 | Native extension and standalone MCP server built from `d765912` | Native search returned a citation supplied only by a loopback fixture. The host connected to the standalone server and listed all four tools. | Real-provider calls, `intelli_research`, MCP tool calls, interactive rendering and registry installation. | [2 December audit](#pi-170-verification-2026-12-02) |
| `Pi` 1.8.0 | Native extension and standalone MCP server, local audit build | Native research, MCP-client research and an independent MCP batch completed. A loopback fixture verified citation recovery and one native session usage entry. | Forced stateless MCP failed; leave `protocol` unset. Interactive rendering, concurrent real SDK sessions, registry installation and the full live suite were not tested. | [3 December audit](#pi-180-verification-2026-12-03) |
| Node.js 26.13.1 on Linux x86-64 | Standalone 0.24.0 candidate, independent installation from a local tarball | The installed server answered protocol requests and fetched a page from a local test server using its native fetch libraries. | Provider access and fetching on macOS or Windows. | [Runtime and dependency checks](#standalone-mcp-server-curio-datamcp-intelli-search) |
| Claude Code 2.1.330 | Plugin with local 0.25.0 server tarball | The host called the plugin and returned research in the credentialed scenario. | Research with the published server. | [22 November suite](#0250-candidate-verification-2026-11-22) |
| Claude Code 2.1.327 | Marketplace plugin, public MCP 0.24.0 | The host connected and exposed the installed skill. | Inference. | [18 November registry check](#published-0240-registry-pin-verification-2026-11-18) |
| Codex command-line interface (CLI) 0.160.1 | Plugin with local 0.25.0 server tarball | The credentialed command-line session called `intelli_research` and the server recorded a completed result. | Research with the published server or in the interactive interface. | [22 November suite](#0250-candidate-verification-2026-11-22); [earlier 0.24.0 check](#0240-candidate-verification-2026-11-18) |
| Codex CLI 0.160.1 | Marketplace plugin, public MCP 0.24.0 | Codex listed the enabled server and found its skill. A separate client verified the server's four tools. | The Codex listing did not establish a connection or a research result. | [18 November registry check](#published-0240-registry-pin-verification-2026-11-18) |
| DeepSeek Harness 0.2.2-rc.1 | Local 0.24.0 bundle and server | Search and three-page research completed. A separate search worked with a stored key. | Public installation, the Web interface and other approval policies. | [Credentialed host check](#deepseek-harness-evidence-and-limits) |
| DeepSeek Harness 0.2.2-rc.1 and rc.5 | Local README-unification candidate, manifests at 0.25.0 | Installation, tool and skill discovery, removal and reinstallation passed on both hosts. | Provider access on either host; public installation. | [23 November candidate](#readme-unification-candidate-verification-2026-11-23) |
| DeepSeek Harness 0.2.2-rc.1 | Unpublished 0.25.0 bundle launching the public 0.25.0 MCP server | The pinned server started and exposed four tools and the skill. | Public installation of the bundle; inference. | [Local bundle launcher](#published-0250-packages-and-pre-bootstrap-dsh-verification-2026-11-22) |
| DeepSeek Harness 0.2.2-rc.1 | Public bundles installed by npm package name: 0.25.0, 0.25.1 and 0.25.2 | Each launched the matching public server, exposed all four tools and the skill, and passed removal and reinstallation. | Inference through the public bundle or an in-place upgrade. | [First public installation](#public-dsh-profile-installation-2026-11-22); [patch checks](#published-readme-patches-2026-11-23) |
| `Pi` 1.8.0 and pinned floor host 0.86.0 | Native extension and standalone MCP server, local 0.27.0 builds | Native and MCP-client research completed, including an independent MCP batch. The floor scenario harvested 10 citation annotations through the fetch-tee fallback. | One floor-host scenario. The full suite's passes span two commits and do not establish registry-installed research. | [8 December publication](#0270-publication-2026-12-08) |
| Claude Code 2.1.337 | Plugin with local 0.27.0 server tarball | Three factual lookups used `intelli_search`: skill disabled, loaded automatically and loaded explicitly. One comparison session used `intelli_research` and passed the configured page-cap check. A separate dummy-key check verified delivery of the configured key to the server process. | Research with the published server through the plugin. | [8 December publication](#0270-publication-2026-12-08) |
| Claude Code 2.1.337 | Marketplace plugin from the release branch, public MCP 0.27.0 | The host connected to a copy of the server that `npx` had downloaded from the registry into a clean cache, and it listed the installed skill. | Inference through the public server. | [8 December publication](#0270-publication-2026-12-08) |
| Codex CLI 0.160.1 | Plugin with local 0.27.0 server tarball | The credentialed command-line session called `intelli_research`; the call completed and the server wrote its cache in the working root. | Research with the published server. | [8 December publication](#0270-publication-2026-12-08) |
| Codex CLI 0.160.1 | Release-branch marketplace plugin configured to request MCP server 0.27.0 from npm | Codex listed the enabled launcher with the exact package pin and found the installed skill. | The listing did not establish a connection or a research result. | [8 December publication](#0270-publication-2026-12-08) |
| DeepSeek Harness 0.2.2-rc.5 | Public 0.27.0 bundle installed by npm package name, launching the public 0.27.0 server | In a clean headless profile the four tools and skill appeared after installation, disappeared after removal and returned after reinstallation. The fetched server passed its default-configuration check. | No inference, interactive interface or in-place upgrade. Public 0.27.0 was not checked on another host version. | [8 December publication](#0270-publication-2026-12-08) |

The [0.27.0 publication record](#0270-publication-2026-12-08) also covers the native npm install smoke test. The earlier [0.25.0 registry check](#published-0250-packages-and-pre-bootstrap-dsh-verification-2026-11-22) covered native installation, a Claude Code connection and Codex launcher and skill discovery. These were installation and discovery checks, not research through the published packages.

These are selected results, not a list of supported versions. The [native extension](../package.json) declares `Pi` 0.86.0 or later. The [standalone server](../packages/mcp/package.json) requires Node.js 22 or later. The [DeepSeek Harness bundle](../plugins/dsh/package.json) requires Node.js 24.9 or later and declares `dsh` `>=0.2.2-rc.1 <0.3.0`. A version within those ranges but absent from the records is unverified here, not necessarily unsupported.

For other versions, use the [host and runtime records](#host-and-runtime-records). For a specific package, use the [release records](#package-release-records), which distinguish the local suite from checks made after publication. Registry tags and dependency-audit counts describe the day of the check.

## Evidence Classes

Two details determine how far a result applies: **where the package came from** and **what the check exercised**. Installing a local tarball answers a different question from installing by name through a public registry. Either can be tested without a model call. An actual research result needs provider access and evidence that the host received or saved the result.

| Check | What It Establishes |
|---|---|
| Deterministic | Unit, contract, protocol and packaging tests exercise the selected behaviour without model inference. Package installation can still need registry access. |
| Live: `Pi` host | Research ran through the native extension or `Pi`'s MCP client with a real provider. |
| Live: credential-free host | Installation, connection, discovery, credential delivery or tool execution against a fixture was checked as stated. A dummy key cannot establish provider access. |
| Live: credentialed host | A real host session used the credential route named in the record. The repeatable Claude Code scenario used a non-refreshing token; the Codex scenario used a dedicated test login, not a copy of the operator's login. |
| One-time recorded | The 4 October credentialed observations are historical, not repeatable test instructions. Copying an OAuth login can invalidate the operator's refresh-token chain. |

In the records, **local-tarball** means installation from a packed local build. **Registry-pin** means a check against an exact published server version. An unpublished profile bundle starting a published server verifies the launcher; it does not verify installation of the bundle by name. To distinguish the public executable from a workspace copy, the independent registry probes used an isolated consumer, checked the resolved package identity or version, and queried the server directly over standard input/output (stdio). The dated records identify exceptions. CI means continuous integration; publication times are in Coordinated Universal Time (UTC).

## Host and Runtime Records

- [`Pi` versions and native peers](#native-pi-extension-curio-datapi-intelli-search), including targeted [1.8.0](#pi-180-verification-2026-12-03), [1.7.0](#pi-170-verification-2026-12-02), [1.6.0](#pi-160-verification-2026-11-21), [1.5.0](#pi-150-verification-2026-11-03), [1.3.0](#pi-130-verification-2026-10-16) and [1.2.0](#pi-120-verification-2026-10-13) interface audits.
- [Standalone server runtimes and fetch libraries](#standalone-mcp-server-curio-datamcp-intelli-search).
- Host plugins: [Claude Code](#claude-code-evidence-and-limits), [Codex](#codex-evidence-and-limits) and [DeepSeek Harness](#deepseek-harness-evidence-and-limits).

### Native `Pi` Extension (`@curio-data/pi-intelli-search`)

| `Pi` Host | Check and Result |
|---|---|
| 0.81.1 | A branch build completed quick search through the older model interface on 4 October. This host is below the current minimum. |
| 0.86.0 | A dependency-isolated branch build completed quick search on 4 October. Native research then passed on local commit `a52bd31` and in the merged [0.17.0 suite](#floor-modernisation-verification) on 8 October. |
| 1.0.0 | The 2 October audit verified the request hooks used to configure search and recover citations against `pi-ai` 1.0.0. |
| 1.0.1 and 1.0.2 | Development hosts for the shared-engine checks, including research through `Pi`'s MCP client in scenario 11. |
| 1.0.4 | The [0.16.0 candidate](#provenance-generation-verification) passed the full paced suite. |
| 1.1.0 | Native research passed on local commit `a52bd31`; the [0.17.0 merged suite](#floor-modernisation-verification) also exercised `Pi` as an MCP client. |
| 1.2.0 | [Native and MCP-client research](#pi-120-verification-2026-10-13), followed by the full [0.18.0 candidate suite](#0180-candidate-verification-2026-10-13). |
| 1.3.0 | [Targeted native research](#pi-130-verification-2026-10-16) on the 0.18.0 runtime and a separate [0.19.0 candidate suite](#0190-candidate-verification-2026-10-16). |
| 1.5.0 | [Native and MCP-client research](#pi-150-verification-2026-11-03) on the 0.20.0 and 0.21.0 trees. |
| 1.5.2 | The [0.23.0 suite](#0230-candidate-verification-2026-11-11) passed 15 of 15 in one run. For [0.24.0](#0240-candidate-verification-2026-11-18), 15 of 17 passed together; the other two passed separately. |
| 1.6.0 | [Targeted native and MCP-client runs](#pi-160-verification-2026-11-21) and two subsequent full suites on the [0.25.0 candidate](#0250-candidate-verification-2026-11-22). |
| 1.7.0 | [Native search against a fixture and MCP tool discovery](#pi-170-verification-2026-12-02). The retry comparison found a difference in error handling. |
| 1.8.0 | [Native and MCP-client research, an MCP independent batch and a native usage-entry fixture](#pi-180-verification-2026-12-03). The audit adopted retry and session-accounting improvements. |

**Minimum-host check.** On `a52bd31`, scenario 15 completed native research on 0.86.0 and recovered 13 provider citations without the newer stream hook (`search.linksReturned=1`, `search.annotationsHarvested=13`). The host installation was isolated, but the extension still resolved its one runtime peer value, `CONFIG_DIR_NAME`, from the checkout. The value was identical across the supported range. The subsequent catalogue-hint fix (`3ddd9f7`) affected only the error path. On the same commit, scenario 01 on 1.1.0 recorded one successful fetch and 1,464 synthesis characters. Neither targeted run was the full merged-tree suite.

**Installed dependencies are not tested hosts.** The October fresh-tarball checks resolved `pi-ai` 1.1.0 and 1.3.0 and verified native loading and registration. The [0.20.0 installation check](#0200-candidate-verification-2026-11-02) resolved `pi-ai` 1.5.0. None of those installations alone established a live `Pi` research result. `Pi` 1.4.0 was installed for development before the 1.5.0 audit; the 0.20.0 suite record does not identify 1.4.0 as its host. No separate live or static 1.4.0 verification is claimed.

### Standalone MCP Server (`@curio-data/mcp-intelli-search`)

On Linux x86-64, a clean installation used the native fetch libraries to retrieve a page from a loopback server. The protocol checks exercised the standalone server without provider inference. Neither check establishes compatibility on another operating system.

| Component | Tested Version | Evidence |
|---|---|---|
| Node.js | v24.19.0 | Development and verification runtime used for standalone gates; later candidate runtimes are listed separately |
| Node.js | v26.13.1 | Development runtime for the 0.23.0 and 0.24.0 candidate gates, including the independent tarball install gate (whose isolation harness uses `module.registerHooks()` since 0.23.0) |
| Node.js | 22 (floor) | `engines: >=22`; CI validates the aggregate build, test and install gates on Node 22 |
| MCP SDK | `@modelcontextprotocol/server` 2.3.1 (repository lockfile) | Protocol suite: initialisation, server instructions, tool listing, schema rejection, all four operations, degraded outcomes, progress, cancellation, queued cancellation, shutdown and clean stdio framing (deterministic). Earlier phases verified 2.3.0 |
| Fetch assets | `wreq-js` 2.3.1, `defuddle` 0.19.4 (repository lockfile) | Independent tarball install gate fetches from a loopback fixture through the installed native assets on Linux x86-64; other platforms are not verified. Earlier phases verified `wreq-js` 2.3.0 and `defuddle` 0.16.0 |

### Host Plugins

The [lookup table](#compatibility-matrix) separates research through local builds from discovery and connection checks through published plugins. The following records give the host-specific installation and credential behaviour.

#### Claude Code Evidence and Limits

On Claude Code 2.1.289 a local plugin session completed research and saved a report. A separate [2.1.291 candidate check](#release-candidate-verification) confirmed that the host model also received the summary and cache paths. The subsequent registry checks used a dummy key and did not verify inference.

| Capability | Evidence | Limits |
|---|---|---|
| Installation and Skill Discovery | On 2.1.289: strict plugin/marketplace validation, marketplace add, install, `claude mcp list` connection and `claude plugin details` skill discovery | Credential-free dummy values, local-tarball class |
| Required Key Option | The server is withheld while `openrouter_api_key` is unset. Once set, it reaches the process as `OPENROUTER_API_KEY` over a different exported value and is stored under `pluginSecrets` in `.credentials.json` on Linux | Dummy-value check on 2.1.289; not a claim about every platform |
| Real Research | A `claude -p` session connected, called `intelli_research` without a tool error and wrote a completed `mcp` sidecar in the project cache (2026-10-05) | Credentialed host, local-tarball class; model-visible answer verification is separate in [Release Candidate Verification](#release-candidate-verification) |
| Registry Installation | Isolated `CLAUDE_CONFIG_DIR`, marketplace from `Curio-Data/pi-intelli-search`, plugin install, key via `--values-stdin`, configuration as instructed, and connection through the `npx` launcher: `0.15.0-alpha.0` on 2.1.289 (2026-10-05); published `0.15.0` on 2.1.292 (2026-10-07), plus a direct `--version` probe of the published package returning `0.15.0` | Registry-pin class; connection does not establish full research |
| Tool Names and Paths | Qualified tool names observed in one credentialed session; `${CLAUDE_PROJECT_DIR}` expansion in MCP `env` verified | One-time recorded on 2.1.289 only |

One-time setup observations on 2.1.289 (2026-10-05): an optional unset key option sent an empty `OPENROUTER_API_KEY`, overriding an exported value; `${user_config.KEY:-fallback}` was unsupported. These observations motivated the required option. Installation printed a needs-configuration notice rather than prompting. `claude plugin configure --values-stdin` reported `Restart Claude Code to apply it`; an open session retained its loaded value through `/mcp` reconnect until the operator set the key through `/plugin` Configure. Uninstall emptied the plugin data directory. Host documentation lists `--values-stdin` from 2.1.285, a documentation statement rather than a local check of that version.

#### Codex Evidence and Limits

On Codex CLI 0.160.1, a local plugin started without a key, reported the missing credential on a tool call, then completed research after setup. In the registry checks the host listed the enabled launcher and installed skill; a separate protocol client verified the server. An enabled launcher alone is not a connection.

| Capability | Evidence | Limits |
|---|---|---|
| Installation and Skill Discovery | Marketplace add, `codex plugin add` installation, installed-cache layout and `codex debug prompt-input` skill discovery; registry-pin class: marketplace from `Curio-Data/pi-intelli-search` into an isolated `CODEX_HOME`, installation from the committed catalogue, `codex mcp list` showing `intelli_search` enabled on the `npx` pin, and a direct stdio `initialize` plus `tools/list` against the registry-pulled server returning all four `intelli_*` tools (2026-10-05, `0.15.0-alpha.0`) | Credential-free, both evidence classes |
| Real Research | A real `codex exec` session through the installed plugin with pre-approved plugin tools: completed `intelli_research` call and `mcp` sidecar (2026-10-05) | Credentialed host with a dedicated login, local-tarball class |
| Zero-Configuration Startup | On 0.160.1, a fresh local-tarball plugin session with no configuration, workspace or credential exports called `intelli_search` and received actionable missing-key guidance (2026-10-26) | Credentialed host, local-tarball class; proves startup and tool discovery, not provider access |
| Persistent Credential Recovery | On 0.160.1, `setup` received the key through standard input; a subsequent session with all three former exports unset and a non-default `XDG_CONFIG_HOME` completed research through `codex exec --cd` from a different directory and wrote the `mcp` sidecar in the selected working root (2026-10-26) | Credentialed host, local-tarball class; the no-restart credential-file check is deterministic |
| Unattended Approval | `codex exec` cancels a plugin MCP tool call that would prompt (`user cancelled MCP tool call`) even with `approval_policy = "never"`; `default_tools_approval_mode = "approve"` in the plugin's `mcp_servers` table allows it | Recorded on 0.144.5 |
| Plugin Layout | The 0.144.5 inspection found the CLI ignored the portable Agent Plugins layout; the shipped bundle uses the compatibility layout | One-time inspection |
| Excluded Surfaces | The terminal user interface (TUI) and integrated development environment (IDE) extension were not exercised | The Phase 5 record describes the IDE extension as lacking plugin support at that time; not a fresh compatibility check |

#### DeepSeek Harness Evidence and Limits

Research and stored-key recovery passed with a **local** bundle on rc.1. Public installation by name passed separately on rc.1 **without inference**. The November rc.5 checks were credential-free and used a local bundle. The [0.27.0 publication check](#0270-publication-2026-12-08) later verified public installation by name on rc.5 without inference.

On 22 November 2026, Linux scenario 19 exercised the local `0.24.0` server and profile bundle through [_DeepSeek Harness_](https://github.com/deepseek-ai/deepseek-harness) `0.2.2-rc.1`. Each of three fresh headless sessions completed one `mcp__intelli__*` tool call and returned an answer with a source address. Search and three-page research used `OPENROUTER_API_KEY` from `$DSH_HOME/.env`; a second search used the credential file written by `setup`, with an empty environment value. Research wrote a completed MCP sidecar and a report with three inventory entries in the launch project's `.search/`. The request named `nodejs.org`, but one fetched source was from Cloudflare. This matches the engine's design: `domains` guides the search but is not a fetch allowlist.

With the scenario's single-call guard, `workspace-write` mode and `never` approval policy, all three MCP calls were admitted without a prompt. Other policies were not tested. Separately, inspection of the rc.1 skill registries on 18 November established that a same-name project skill outranks the bundled runtime skill; a user skill does not. Credential-free checks also passed on `0.2.2-rc.5`. Other versions in the declared `>=0.2.2-rc.1 <0.3.0` range are untested. The cold start using the packed bundle and public MCP server was measured once on rc.1; [installation by name](#public-dsh-profile-installation-2026-11-22) was verified separately after publication.

The Web **Add plugin**, **Versions** and **Update** routes, the shipped `web` profile and any update between bundle versions have not been exercised; every check used an isolated profile created from the headless template. Maintainer evidence: main checkout `evidence/2026-11-22-dsh-host/verification-receipt.md`.

## Native Host Audits

These audits compare a new host with its predecessor, then record which host behaviours were checked at runtime. A successful type check establishes that the extension compiles against the inspected declarations, not that every tool or provider was exercised. The records are ordered by host version, newest first.

### `Pi` 1.8.0 Verification (2026-12-03)

The remediated local build completed native research through scenario 01 and research through `Pi`'s MCP client in scenario 11, including its independent two-question batch. The final native run recorded `fetch.succeeded=1` and `collate.summaryChars=1176`; the initial run recorded 2,056. The initial isolated profiles contained `{}` in `models.json`, and the host warned that `providers` was missing without preventing completion. The requirement is unchanged from 1.7.0, so this is not a new 1.8.0 regression. The final profiles used a valid empty provider map and emitted no such warning. These targeted live checks establish pipeline completion, not answer accuracy. The `domains` argument guides discovery; it is not a fetch allowlist. They are not a full release suite or a registry installation.

The final extension source type-checked with its imports mapped to the shipped 1.8.0 declarations, with an explicit exit-status receipt. A compile-only assignment also confirmed that the local `NativeUsageRecord` is assignable to the host's `UsageRecord`. Compared with 1.7.0, `pi-ai`'s top-level `index.d.ts` and the model-registry declarations were byte-identical; the provider request and citation hook signatures were unchanged. The extension interface added `ExtensionAPI.appendUsage()` and its `UsageRecord` type. Changes in `pi-ai`'s `types.d.ts` concern image generation and session identifiers for image or classifier calls; the text research pipeline uses neither. `provider-composer.js` was unchanged, and `remote-catalog-provider.js` migrated old OpenRouter chat-image identifiers in saved or fetched catalogue data. The extension does not use that image API. The host's changelog parser was unchanged.

**Retry behaviour.** The host added three retry patterns: `^throttling error:`, `upstream.?sse.?stream.?failed` and `provider stopped with: malformed_response`. The audit copied them into the [shared classifier](../src/core/util.ts) and replaced the parity fixture with a capture from 1.8.0. Research can retry a matching diagnostic when its configured budget has room and no permanent quota or billing exclusion applies. Behavioural tests cover all three classes and the anchored _Bedrock_ form; they do not induce those provider failures. The standalone OpenRouter adapter makes non-streaming requests and maps provider errors to status-based diagnostics. The new text patterns do not match phrases that appear only in a provider's error body; a retryable status can still trigger a retry.

**Native session accounting.** `Pi` 1.8.0 adds `ExtensionAPI.appendUsage()` for recording usage outside the host's own model messages. Each extension registration owns its recorder, preventing cross-session attribution in concurrent SDK hosts. The native adapter records a session usage entry for each successful completion that returns complete usage, including search, extraction, collation, expansion merges, cache suggestions and output-budget retries. Recording is best-effort, and the extension does not also return that usage on the tool result. Older hosts omit recording, calls with missing or incomplete host usage objects are omitted and recorder failures do not invalidate research. A fully shaped host object can contain zeroes for unreported provider fields; zero does not establish a free call. A host fixture invoked `intelli_search` without an agent-loop call and observed one `UsageEntry` with kind `pi-intelli-search`, model `perplexity/sonar`, 17 input tokens and 3 output tokens. The numbered source recovered from the provider annotation remained intact. A second fixture without a provider usage chunk observed the host's complete zero-valued entry, documenting that zero does not prove a free call. A two-factory deterministic test completed the first registration after the second and confirmed distinct sinks, including absent and throwing second recorders. These checks verify entry creation and ownership, not interactive footer or `/session` rendering. A per-model row combines extension and agent-loop usage when the agent-loop response reports the same provider and model identifier configured for the internal call. A response reporting another model identifier appears under that reported identifier. Two factory registrations in one process verify ownership; two concurrent real SDK sessions were not exercised. The older-host fallback was checked deterministically, not in a separate live floor-host run.

**Domain guidance.** The shared schema descriptions now state that `domains` guides search rather than enforcing a fetch allowlist. This corrects a pre-existing model-facing contract mismatch; it does not change runtime filtering. The native contract fixtures were regenerated for the intentional text change.

**MCP protocol boundary.** In scenario 11, `Pi` connected over standard input/output and listed all four tools with `protocol` unset. Its `mcp.json` included the optional [`$schema` reference](https://pi.dev/schemas/mcp.schema.json) for editors; `Pi` ignores that reference at runtime. In a separate discovery probe, forcing `protocol: "2026-07-28"` returned `Method not found` and listed no tools. The server also logged a configuration warning. Leave `protocol` unset for this server, which still constructs `StdioServerTransport` directly. SDK 2.3.1 provides `serveStdio()` for dual-era negotiation, but adopting it changes connection ownership and requires separate shutdown, queue, cancellation and EPIPE verification. That migration is deferred.

The deterministic suites passed 1,177 native and 163 standalone tests. The lockfile audit reported zero vulnerabilities. Check logs, the retry capture, failed fixture setup attempts and the usage witness are retained locally for the maintainer under `evidence/agents/2026-12-03-pi180-audit/checks/`; the live logs, their SHA-256 checksums and host provenance are under `evidence/agents/2026-12-03-pi180-audit/live/`. These local evidence files are not included in a fresh clone.

### `Pi` 1.7.0 Verification (2026-12-02)

The local build at `d765912` loaded on `Pi` 1.7.0 without a host-specific change. The installed host software development kit invoked `intelli_search` directly and sent one streaming request to a loopback fixture. The tool result contained a numbered source whose URL appeared only in a provider annotation. No agent-loop model ran. Separately, the installed CLI loaded the four native tools and resolved the three registered Sonar models in the profile selected by `--agent-dir`, overriding `PI_CODING_AGENT_DIR`. As an MCP client it connected to the local standalone server with explicit configuration and listed all four tools. These checks cover neither live provider research nor an install from the registry.

The extension type-checked with its imports mapped to the shipped 1.7.0 declarations. From 1.6.1 to 1.7.0, the extension and model registry declarations were byte-identical; the provider request and citation hooks kept their signatures. The changelog-parser check and the repository's deterministic suites passed. The removed host installation telemetry is unrelated to the extension's local research records. The [1.7.0 release](https://github.com/earendil-works/pi/releases/tag/v1.7.0) adds image generation options and improves [_GitHub Copilot_](https://github.com/features/copilot) prompt caching. Neither requires changes to the text research pipeline. The default research models still resolve. For [custom stage models](PI-CONFIGURATION.md#model-configuration), check the exact provider and model ID: the Qwen Token Plan Individual catalogue replaced `qwen4-max-preview` with `qwen4-max`, `ant-ling` replaced `Ring-2.6-1T` with `Ling-3.1-flash`, and the Cloudflare catalogues for Workers AI and AI Gateway dropped Kimi K2.6 and K2.7 Code. A catalogue entry does not establish access for a particular account.

**Retry behaviour.** Native research does not inherit the retry rules introduced in `Pi` 1.6.1 for the host's own model calls: the extension disables SDK retries and classifies failures in its [shared policy](../src/core/util.ts). The host's classifier was unchanged from 1.6.1 to 1.7.0, but the project's fixture at `d765912` described 1.6.0. The host classified the messages `HTTP 525`, `Provider returned an empty response` and ten other examples as retryable; the extension did not. Both recognised `The provider is temporarily unavailable` and rejected `HTTP 429 insufficient_quota`. These are comparisons of error text, not twelve failed requests: an adapter that adds `server error` to a status already produces a match. The 0.26.0 candidate adopts the host's additional patterns. The host checks above used the earlier build, before that change.

**Profile and diagnostic improvements.** On 1.7.0, use `--agent-dir <dir>` to select a non-default profile; on older hosts use `PI_CODING_AGENT_DIR`. The host's resume commands now retain the non-default profile. In compatible terminals, automatic resume also retains the original resource and restriction flags; the command printed on exit does not repeat those flags. This is documented host behaviour, not a tested terminal workflow. If a custom model is missing, look for a `models.json` warning in the interactive session or on standard error in print, JSON or remote procedure call mode. With an invalid `contextWindow`, the host reported the field and expected type in remote procedure call mode.

Since 1.6.1 more providers emit `after_provider_response` on HTTP errors. At `d765912` [the footer](../src/index.ts) appended `s` to the raw `Retry-After` header on a 429, and [the native per-call hook](../src/llm.ts) read only a numeric delay on 429 and 5xx responses. The 0.26.0 candidate accepts an HTTP date in both paths: the footer displays the remaining seconds requested by the provider. For a retryable failure, research uses the header when the diagnostic text does not specify a delay, subject to the configured retry cap. [The standalone adapter](../packages/mcp/src/providers/openrouter.ts) already parses both forms.

The check logs and classifier examples are retained locally in `evidence/agents/2026-12-02-pi170-audit/checks/`, outside Git. The repository lockfile audit on the same day reported two high and three critical entries in the development dependency tree, which pins the development host to 1.1.0. It did not audit the installed 1.7.0 distribution or the production tarballs.

### `Pi` 1.6.0 Verification (2026-11-21)

On 21 November 2026, native research and research through the MCP client completed on `Pi` 1.6.0. The MCP check also completed an independent two-question batch. These were targeted checks of local code, not a full release suite or installation from the registry.

The extension compiled against the shipped 1.6.0 declarations. Compared with 1.5.2, the model registry, provider stream hook and request hooks used by the extension were unchanged. The terminal renderer now returned a read-only array; the extension did not mutate it, and its renderer tests passed. The changelog-parser check also passed. Catalogue personalisation still preserved the registered search models. No change to model defaults was needed.

The retry comparison found four new transient-error patterns: a closed connection, a group of Node.js socket error codes, a reset by the peer and a WebSocket connection limit. The extension adopted all four. Some socket errors, including `ECONNRESET`, were already retried; five regression cases checked the newly covered failures. Both deterministic suites passed. An independent review confirmed the classifier change and found no breaking host interface used by the extension. It did not establish a cheaper or better extraction model; no such comparison was run.

On the tree committed as `56197da`, the first native attempt exited successfully without a completed research record; the log did not identify why. The second recorded one successful fetch and 4,559 synthesis characters with extension version 0.24.0. The MCP scenario connected all four tools and completed direct and batch research. Both scenarios had also passed before the classifier change on `bfc962b`. The four live logs and their SHA-256 checksums are retained in `evidence/agents/2026-11-21-pi160-audit/live/`.

### `Pi` 1.5.0 Verification (2026-11-03)

On 3 November, native and MCP-client research passed on `Pi` 1.5.0, first on the 0.20.0 runtime and then on the 0.21.0 candidate. Two changes followed the audit: alignment with the host’s retry rules and native release notes for its Extension Updates display. The checks here did not exercise that display or run the full suite.

The extension compiled against the shipped 1.5.0 declarations. The model registry and catalogue composition retained the behaviour used for native model calls and custom model registration. Removing the host’s [_TypeBox_](https://github.com/sinclairzx81/typebox) re-exports did not break the extension: it imported TypeBox directly.

The host moved tool-argument validation to `@earendil-works/pi-schema`. A probe using the 1.5.0 validator and a schema shaped like the research schema still accepted extra properties and coerced numeric strings in the cases tested. This was not a comparison of every schema or input. The host also began honouring a saved untrusted-project decision in more cases. The trusted-project scenario explicitly supplied its trust record.

Scenarios 01 and 11 passed on the 0.20.0 runtime and on the final 0.21.0 tree (`fetch.succeeded=1`, `extensionVersion=0.21.0`). Before the final run, review caught a packaging error: adding the changelog configuration had replaced the other `pi` manifest entries. The corrected package retained them, and the tarball gate checked them together. See the [0.21.0 suite record](#0210-candidate-verification-2026-11-03) for the later release tests.

The [0.21.0 changes](../CHANGELOG.md#pi-0210---2026-11-03) adopted two new permanent-failure patterns and six new transient patterns from the host, along with its status-code match. The native adapter could see provider diagnostics that the standalone adapter deliberately discarded; the latter could therefore retry a usage-limit `429` until its attempts ran out. The native package also shipped `PI_CHANGELOG.md` in the format expected by Extension Updates. The release packaging test did not exercise the panel.

### `Pi` 1.3.0 Verification (2026-10-16)

On 16 October, native research completed on `Pi` 1.3.0 with the 0.18.0 runtime. The host changed how it called the Kimi provider, but the extension’s configured host-model call still worked. The extension also compiled against the shipped declarations. The full 0.19.0 suite was a separate check.

Compared with 1.2.0, the model registry, tool definitions and stream hooks used by the extension were unchanged. The host still merged the extension’s [_Perplexity_](https://docs.perplexity.ai) entries after personalising the OpenRouter catalogue. The extension type-checked against the shipped declarations, and the deterministic tests passed.

The 1.3.0 [upstream release](https://github.com/earendil-works/pi/releases/tag/v1.3.0) moves the `kimi-coding` provider to [_OpenAI_](https://platform.openai.com/docs/api-reference/chat) Chat Completions at `https://api.kimi.com/coding/v1` and requires `models.json` base URL overrides for that provider to include `/v1`. K3 remains in the catalogue. Neither the extension nor its end-to-end harness writes a `kimi-coding` base URL override, so the requirement has no effect here; `test/e2e/lib.sh` at the time selected `kimi-coding/k3` as the agent-loop model when its key existed. `pi mcp list [--json]`, used by `test/e2e/11_mcp_stdio.sh`, is unchanged, and no print-mode exit-code behaviour changed.

The recorded live check passed `test/e2e/01_main.sh` on 2026-10-16 against the 0.18.0 runtime (tree `a26040e`, before the classifier alignment), with the agent loop on `kimi-coding/k3`, exercising the provider's new protocol: completed outcome, `fetch.succeeded=1`, nonempty synthesis (`collate.summaryChars=1302`) and pipeline stages on the OpenRouter defaults. This is a targeted research check of the host interfaces, not a full paced-suite result; live evidence for the 0.19.0 runtime is recorded in [0.19.0 Candidate Verification](#0190-candidate-verification-2026-10-16).

Three upstream changes were assessed as opportunities. Two are pure host behaviour and prompted no code change: malformed tool-call arguments now fail validation with the raw text shown to the model instead of silently running partially parsed arguments, and `--model` now prefers a credentialed provider when several providers offer the match. The third did prompt a change: the host's automatic retry now covers gateway `Unable to forward upstream stream` and `The service is temporarily unavailable` errors for its agent loop, and the extension's shared retry classifier was aligned with the full `Pi` 1.3.0 retry list, including the quota/billing fail-fast exclusions, in 0.19.0 (see the [changelog](../CHANGELOG.md#pi-0190---2026-10-17)). The peer floor remains `Pi` >= 0.86.0 and model defaults are unchanged.

### `Pi` 1.2.0 Verification (2026-10-13)

On 13 October, native research and research through the MCP client completed on `Pi` 1.2.0. A completed research call could still be followed by a truncated final host answer: exit status alone was not a research verdict.

These local checks preceded publication of 0.18.0. The [changelog](../CHANGELOG.md#pi-0180---2026-10-13) records the schema change shared by both packages. See the separate [published MCP](#published-0180-registry-pin-verification-2026-10-13) and [native installation](#published-0180-native-package-verification-2026-10-13) records.

The 1.2.0 audit compared the host with 1.1.0. The model registry, citation stream hook, payload and fetch hooks, sampling metadata and tool annotations used by the extension were unchanged. The [upstream breaking changes](https://github.com/earendil-works/pi/releases/tag/v1.2.0) concerned other interfaces. In particular, the host stopped listing MCP resources on connection; the research check used tool discovery, not resource listing.

The recorded live checks passed `test/e2e/01_main.sh` through the native extension and `test/e2e/11_mcp_stdio.sh` through `Pi`'s MCP client on 2026-10-13. These are targeted research checks, not a full paced-suite result or verification of every setting. `Pi` 1.2.0 no longer lists MCP resources while connecting.

The 1.2.0 checks distinguished research completion from the exit status of the host agent. `Pi` 1.2.0 print mode exits `1` when the final summary reaches its output-token limit, including after a completed research call. `test/e2e/lib.sh` accepts a fresh sidecar only when it records a completed outcome, successful fetch and nonempty synthesis, regardless of that exit code; it distinguishes a truncated attempt without that evidence. The MCP scenario applies the same completed-outcome predicate in its retry loop and separately checks report existence, adapter identity and completed outcome. The pinned floor-host scenario retains its exit-`0` gate. This harness adaptation does not change the extension's research result or guarantee a complete agent-loop summary.

[_OpenRouter_](https://openrouter.ai) personalisation filters the built-in chat catalogue before `models.json` entries merge, so the extension's registrations survive. Registration remains unconditional and does not establish account access; see [Native Model Registration](ARCHITECTURE.md#custom-model-registration) for the decision and metadata trade-off. The published [settings schema](https://pi.dev/schemas/settings.schema.json) permits extension namespaces without validating their contents; the [models schema](https://pi.dev/schemas/models.schema.json) accepts the registration shape. The native research schema adds `minimum: 1` for `maxUrls`, displayed as an `@minimum` constraint by `Pi` 1.2.0 codemode; the runtime default and configured upper cap are unchanged.

## Shared Constraints

- A shipped launcher requests an exact server version through `npx`; starting with an empty package cache needs network access. The standalone server declares Node.js 22 or later, but the DeepSeek Harness bundle requires Node.js 24.9 or later. Each registry check applies to the pin named in its record.
- Credentialed research ran through local packages for Claude Code, Codex and DeepSeek Harness. Public-package checks established the installation, discovery or protocol behaviour named for each host. None of these records establishes a full research call through a registry-installed plugin.
- Only [_OpenRouter_](https://openrouter.ai) is a verified standalone inference provider. Other OpenAI-compatible endpoints are not claimed: reasoning, search-tool and citation behaviour differs between compatible-looking endpoints.
- _macOS_ and _Windows_ are not verified for any artefact; the fetch dependency's native assets are exercised on _Linux_ x86-64 only.

## Package Release Records

Use these records to check a particular release. A **candidate** record covers the named local build. Its **published** records cover the exact package fetched after publication. Historical registry tags, checksums, timings and test counts below apply only to the named date and build.

For releases 0.16.0 through 0.19.1 the original local logs and review reports were not retained. Links to them were removed on 9 November 2026. Exact-commit CI runs and registry metadata remain checkable where cited; for the 0.16.0 and 0.17.0 live suites and installation checks, only the recorded verdicts remain. From 0.20.0 the local evidence is indexed in the maintainer’s `evidence/` directory. Those files are not included in a fresh clone.

### 0.27.0 Publication (2026-12-08)

Version 0.27.0 of the native `Pi` extension, the standalone MCP server and the dsh bundle was staged by explicit dispatch. npm published the native and standalone packages at 10:10 UTC and the bundle at 10:29 UTC on 8 December 2026. npm lists signed provenance for all three packages. All three release tags identify `07c6433`.

Each downloaded tarball matched the SHA-1 that npm reported at staging. The shipped native README matched the tag's `pi.README.md`; both native changelogs, `LICENSE` and `NOTICE`, and the standalone MCP README matched their tagged files. All nine dsh bundle files matched the tag byte for byte. The [native publish smoke test](../test/run-e2e-publish.sh) installed 0.27.0 from npm, imported the compiled entry point under Node.js and recorded all four tool registrations against a stub extension API. It did not start `Pi` or call a model. These are installation checks; no research call was made through a registry-installed package in this cycle.

**First live dispatch.** This was the first use of the dispatch workflow. On the approved commit, the dispatch tool's `--check` reported `ELIGIBLE` for the native and MCP tags. It refused the dsh tag until its exact MCP pin was public. GitHub recorded each tag in the run's `headBranch` field, and all three runs staged their packages through npm's trusted publisher. Creating the GitHub Releases for these tags did not start a staging run.

**Release gates.** The [release-branch CI run](https://github.com/Curio-Data/pi-intelli-search/actions/runs/48034163025) and all 15 local release checks passed on `07c6433`. The repository lockfile audit reported zero vulnerabilities after the `cross-spawn` override was set to `7.1.1` for the [4 December advisory](https://github.com/advisories/GHSA-w3gc-668g-rf8f). The overridden dependency is development-only in that lockfile. The native registry smoke test passed; npm reported two low-severity entries during installation. A separate audit of a fresh 0.27.0 installation also reported two low-severity entries: one `minimatch` advisory ([GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w)) and one entry for the affected `@earendil-works/pi-coding-agent` peer. A fresh-context review reported five findings in the release notes. Four text fixes passed follow-up review, and the changelog sections were re-dated before tagging to match the publication day.

**Live suite.** The 19 suite scenarios (01 to 18 and 20) all passed across two dates, with no skips. On 7 December, 17 passed in one parallel run on `5468eb3`. On 8 December, scenarios 12 and 13 passed separately on the tagged commit `07c6433`. That commit changed only the dates in the two changelog files and scenario 12's test harness; the shipped runtime was unchanged. In scenario 12, Claude Code 2.1.337 reported that it had not checked the server because the scratch workspace was not trusted; the host's Claude Code binary had been updated on 4 December, and the preceding recorded pass on 2 December used 2.1.334. The updated test recorded trust for that workspace before the dummy-key checks. In scenario 13, the model supplied a hostname with a path in `domains`. The server refused it, the corrected call succeeded, and the test still failed because it requires every call to succeed. The host versions were `Pi` 1.8.0 (0.86.0 in the floor scenario), Claude Code 2.1.337, Codex CLI 0.160.1, DeepSeek Harness 0.2.2-rc.5 and Node.js 26.13.1. Scenario 19, the separately gated credentialed DeepSeek Harness check, is outside the suite and did not run.

**Checks after publication.** From the release branch's catalogues, Claude Code 2.1.337 reported a connection and listed the installed skill. In a repeat from a separate npm package root, Claude Code connected using the 0.27.0 server that `npx` downloaded into a clean cache; the registry-origin receipt distinguishes that repeat from the first connection check. Codex CLI 0.160.1 listed its enabled launcher pinned to that version and found the installed skill; its listing did not check a connection.

The public dsh bundle was installed by npm package name in a clean, headless `0.2.2-rc.5` profile. The sandbox used a scratch home and mounted the test inspector without exposing the operator's home or the full checkout. All four tools and the skill appeared after installation, disappeared after removal and returned after reinstallation. The fetched public MCP server passed `--host dsh --check-config` with the built-in defaults. With a fresh cache, the headless discovery probe took 4.168 seconds from launch to its expected missing-credential exit, within the check's 60-second limit. It made no inference call. That check was rehearsed against the already public 0.26.0 bundle first; its receipts are beside the 0.27.0 ones.

**Limits.** None of these checks ran research through a registry-installed package. They did not exercise interactive usage rendering or two concurrent real `Pi` sessions through the software development kit. The retry patterns were checked deterministically, not by inducing the corresponding provider failures. No check in this record verified _macOS_ or _Windows_. Maintainer receipts are under `evidence/release-dispatch/` and `evidence/agents/2026-12-07-release027/`; they are not included in a fresh clone.

### 0.26.0 Release Preparation (2026-12-02)

The release branch passed the repository dependency audit after updating development dependencies. A fresh standalone MCP consumer also audited clean. The runtime dependency declarations and native peer minimum did not change.

The scenario 11 check now verifies the second query's returned report rather than requiring it to fit in the host's preview. Replaying the saved 0.25.2 response through the installed `Pi` 1.7.0 output limiter removed the heading from the preview; the revised check found the heading, report text and member path in the saved full response. This was an offline replay, not a new provider research result. The local receipts are in `evidence/agents/2026-12-02-release026/checks/`.

<a id="published-readme-patches-2026-11-23"></a>
### 0.25.1 and 0.25.2 Published README Patches (2026-11-23)

Public installation of both DeepSeek Harness patches passed on Linux with rc.1: each bundle started its matching server and exposed all four tools and the skill. Neither installation check made a model call.

MCP and dsh `0.25.1` were published from `9d986a2`. The [MCP](https://github.com/Curio-Data/pi-intelli-search/releases/tag/mcp-v0.25.2) and [dsh](https://github.com/Curio-Data/pi-intelli-search/releases/tag/dsh-v0.25.2) `0.25.2` releases followed from `3608129`, with [release-commit CI](https://github.com/Curio-Data/pi-intelli-search/actions/runs/45246921309) and [main CI](https://github.com/Curio-Data/pi-intelli-search/actions/runs/45251447287) on the merge at `68baf3b`. Native `Pi` remained at `pi-v0.25.0` (`258b13b`).

Each patch's public dsh tarball contained the tagged README bytes. On Linux with a clean rc.1 headless profile, installation by name launched the matching public MCP version, loaded all four tools and the skill, and passed the configuration check, removal and reinstallation. The cold headless probe, timed from launching the profile until the process exited after tool and skill inspection, took 4.076 seconds for `0.25.1` and 3.844 seconds for `0.25.2`. The latter passed all 118 tagged link checks. These checks made no inference calls and do not establish npm or in-harness visual rendering, an in-place upgrade, or a new credentialed registry result for Claude Code or Codex.

The 0.25.1 suite on `9d986a2` passed all 19 scenarios in one run with no skips. For 0.25.2 on `3608129`, the full release suite passed 18 of 19 scenarios without skips. Scenario 11 passed on one separately approved rerun; scenario 19 is outside the suite and was not run. In the original scenario 11 batch, the saved response recorded two completed queries. Its 21,456 bytes exceeded the `Pi` MCP preview limit of 20,480 bytes. Offline replay removed the second heading (byte offset 10,797), which the harness requires in the preview. That assertion could not pass, but the original trace does not identify the first assertion that exited. The rerun response was 19,926 bytes and passed unchanged. Maintainer receipts in the original checkout: `evidence/agents/release-0252-live-3608129/` (suite result, marker replay, rerun and public installation) and `evidence/agents/release-0251-live-9d986a2/` (previous patch).

<a id="readme-unification-candidate-verification-2026-11-23"></a>
### README Unification Before the 0.25.1 Patch (2026-11-23)

All 19 scenarios passed on the local candidate across attempts, not in one run. Its DeepSeek installation checks used local bundles on rc.1 and rc.5; they did not test the subsequently published patch packages.

Candidate `a7fa391a98c3c512851aeeac2ceb37b05bf0a4cd` derived the DeepSeek Harness package README from the repository README. Its manifests still declared 0.25.0; it was not a release. The 1,085 native and 163 standalone tests passed, as did the fresh-tarball installs, type checks, generated-file and example checks, candidate links, ShellCheck and the dependency audit (zero findings at the time). Independent code and prose review accepted the candidate.

Credential-free host checks used local candidate tarballs on isolated `0.2.2-rc.1` and `0.2.2-rc.5` hosts. Scenario 18 passed 46 checks on each host, and the lifecycle helper passed 40 on each. The setup helper passed 30 checks and scenario 20 passed 27, covering setup output, credential placement and permissions, environment precedence, configuration checks, workspace refusal and redaction. No provider call or operator credential was used. Independent slug verification with `github-slugger` 2.0.0 matched all 15 headings, 13 self-links and 13 contents targets. The generated header comment was not visible in the marked or micromark-family render checks. The host receipts and review decisions are retained locally under `evidence/agents/2026-11-23-dsh-readme-unification/stage4-corrections/`.

The required live scenario 01 passed. The full-suite run passed 16 of 19 scenarios. Scenarios 13 and 14 stopped before inference because their dedicated test credentials were not supplied to the run; after they were supplied, each passed on its first actual execution. Scenario 11 completed its single query but not its independent batch; one explicitly approved retry passed both. All 19 suite scenarios (01 to 18 and 20) therefore have passing evidence, with no skip treated as a pass. Scenario 19, the separately approved credentialed DeepSeek Harness check outside the suite, was not run. The batch failure's cause is not established by the retained log, and no product change occurred between those attempts. The live-gate record, with its exact scope and receipts, is retained locally at `evidence/agents/2026-11-23-dsh-readme-unification/stage5/VERIFICATION.md`.

Web UI behaviour and rendering on npm and GitHub were not checked. The candidate README linked to `mcp-v0.25.0`, where some candidate headings did not yet exist. A check against the local candidate did not establish that the released links worked. The [published patch checks](#published-readme-patches-2026-11-23) tested the later tagged documents.

### 0.25.0 Candidate Verification (2026-11-22)

Two consecutive full live suites passed on the same clean checkout of `f1f7042`. Each ran scenarios 01 to 18 in parallel with no skips. A separate local run on release commit `258b13b` also passed all 18 with no skips. The credentialed Claude Code scenario used 2.1.330 on both the candidate and the release tree. On the release tree, scenario 14 completed research using Codex CLI 0.160.1 and the local plugin. These local runs do not establish which host versions were used for the subsequent registry check. The installed host was `Pi` 1.6.0; scenario 15 used its separately pinned floor host. Scenario 13 verified Claude Code plugin routing with the operator's login path outside the test processes' filesystem view. Scenario 18 verified installation of a **local tarball** on DeepSeek Harness `0.2.2-rc.1`; neither suite tested installation of the dsh package by name from npm. The separately approved credentialed local-bundle study is described under [DeepSeek Harness Evidence and Limits](#deepseek-harness-evidence-and-limits); scenario 19 was not repeated in these suites. The per-scenario results are retained locally under `evidence/agents/2026-11-22-release025-qualified/`.

<a id="published-0250-packages-and-pre-bootstrap-dsh-verification-2026-11-22"></a>
#### Published 0.25.0 Packages and Local Bundle Launcher (2026-11-22)

Both engine packages resolved from npm at `0.25.0` with registry provenance records. The native registry-install check passed; the downloaded tarball matched the registry SHA-1, and its README and native changelog matched the release commit. From clean profiles using the `release/0.25.0` catalogues, Claude Code connected to the pinned public MCP server and Codex listed its enabled launcher and discovered the installed skill. A separate protocol check against the registry-downloaded executable returned server version `0.25.0` and all four tools. No inference was needed for these checks.

On Linux with DeepSeek Harness `0.2.2-rc.1`, the packed **unpublished profile bundle** from the release commit started the public MCP `0.25.0` server in a fresh project outside the npm workspace. The cold headless check took 3.212 seconds, including discovery of all four tools, loading the installed skill and the expected missing-model-credential stop. The public executable passed `--host dsh --check-config`; removing and reinstalling the same tarball removed and restored the tools and skill. This tests the production launcher, **not** public installation of the profile bundle by name. Evidence and the verified tarball are retained under `evidence/2026-11-22-0250-registry/`.

#### Public dsh Profile Installation (2026-11-22)

Installation by name passed on DeepSeek Harness rc.1 without inference. An anonymous npm lookup resolved `@curio-data/dsh-intelli-search@latest` to `0.25.0`; its SHA-512 integrity and SHA-1 matched the retained pre-bootstrap tarball. On Linux with `dsh 0.2.2-rc.1`, `dsh plugin --profile tui add @curio-data/dsh-intelli-search` installed by name into an isolated profile named `tui` created from the headless template. With fresh caches the headless check took 3.104 seconds, discovered four tools and loaded the installed skill. The public MCP executable passed its configuration check; removal and reinstallation removed and restored the tools and skill. This check exercised installation and registration without model credentials, not a paid search or the interactive terminal interface. The cold host process exited `1`; the pass recorded tool and skill discovery and the removal/reinstallation checks, not a successful model response. Receipt for this timed run: `evidence/2026-11-22-0250-registry/dsh/by-name/tui/public-install.log`.

### 0.24.0 Candidate Verification (2026-11-18)

Fifteen of seventeen scenarios passed together on `Pi` 1.5.2; the other two passed separately after test-script changes. Neither rerun exercised its changed diagnostic or selection branch. This was local-candidate research, not a public-package check.

Release-branch commit `242ac70` passes both builds, all native and standalone deterministic tests, generated-file checks, the dependency audit (0 vulnerabilities) and the independent MCP tarball install gate. Release commit `aad9e8e`, which both release tags identify, adds only two live-test script fixes to `242ac70`; neither script is in either package, so the package contents are identical. Exact-commit [release-branch CI](https://github.com/Curio-Data/pi-intelli-search/actions/runs/44350288807) passes on `aad9e8e`, including native-contract types and [_ShellCheck_](https://www.shellcheck.net/). The host stayed at `Pi` 1.5.2 since 0.23.0, so no host-bump drift audit was run.

The full live suite ran in parallel on `Pi` 1.5.2 against `242ac70`. Fifteen of its seventeen scripts passed in that run, including both credentialed plugin sessions (_Claude Code_ 2.1.327, _Codex_ 0.160.1) and research on the pinned `Pi` 0.86.0 floor host with the fetch-tee citation channel live (`search.annotationsHarvested=33`). The agent loop used `openrouter/openai/gpt-6.2-sol`; the pipeline stages used _OpenRouter_. The other two passed on isolated re-runs from the tree committed as `aad9e8e`. Neither re-run exercised its fix: the `04_migration.sh` agent made a single-query call, and `02_cap.sh` passed both cases, so its new diagnostic did not print.

- **`04_migration.sh`:** the agent sent its single question as a batch, and the scenario inspected the newest cache folder, which was the batch folder and has no `report.md`. The migration itself passed. The scenario now skips batch folders; this was a harness fault, not a package fault.
- **`02_cap.sh`:** the agent's call failed the exact-argument check, and the scenario deleted its trace, so the cause is unknown. A failed argument or cache-entry check now prints the shape of every recorded `intelli_research` call (single or batch, query count and page caps) before the trace is removed.

No single run recorded all seventeen scripts passing. The suite records pass or fail, not rate-limit signals. The logs and checksums are in `evidence/2026-11-18-0240-release-verification/`.

#### Published `0.24.0` Registry-Pin Verification (2026-11-18)

Claude Code connected. Codex listed the enabled launcher; the independent probe, not the Codex listing, verified the protocol and tool list. No registry-installed plugin made a research call in these checks.

Claude Code 2.1.327 installed from a clean clone of the release branch. Codex 0.160.1 used `--ref release/0.24.0`. Both found the installed skill. The packages had been staged together, so the checks used the release catalogues before their merge into `main`. The server advertised `queries` and `batchMode`. Under npm 12, `npx` reported the expected version but did not install in the selected cache, so the protocol check used an isolated `npm install` of that same version.

At publication (19:59:53 UTC), `latest` resolved to 0.24.0. The registry supplied signed provenance. The MCP release tag identified `aad9e8e`. Local record: `evidence/2026-11-18-0240-release-verification/registry/`.

#### Published `0.24.0` Native Package Verification (2026-11-18)

The published native 0.24.0 package loaded in a clean installation and registered all four tools. Its README matched the release tag. The check did not run a model call.

The registry-install check ran with an isolated home and agent directory. The package loaded under Node.js and registered its session-start handler. Model registration was idempotent. The native changelog and manifest entries for extensions, skills, image and changelog were present.

The first attempt to stage native stopped because the MCP package was staged but not public. After MCP publication, rerunning the same tag workflow staged the native package.

At publication (20:05:02 UTC), `latest` resolved to 0.24.0. The registry supplied signed provenance. The native release tag identified `aad9e8e`. The downloaded tarball matched the registry SHA-1: `a8069165902d3fedf417d53bed28ba3805cc0e51`. Local record: `evidence/2026-11-18-0240-release-verification/native-registry/`.

### 0.23.0 Candidate Verification (2026-11-11)

All 15 scenarios passed in one local run on `Pi` 1.5.2, including both credentialed plugin sessions and the minimum-host research check. The installation tests below used local tarballs.

Release-branch commit `71fdbbe` passes both builds, all native and standalone deterministic tests, native-contract types, generated-file checks, [_ShellCheck_](https://www.shellcheck.net/) and the dependency audit (0 vulnerabilities). The host-bump audit against the installed `Pi` 1.5.2 found one new upstream retryable pattern in the `pi-ai` retry classifier, which 0.23.0 adopts with a recaptured parity fixture; the changelog parser was unchanged.

The full live suite ran in parallel on `Pi` 1.5.2 against `71fdbbe` and passed all 15 scenarios with none skipped, including both credentialed plugin sessions (_Claude Code_ 2.1.322, _Codex_ 0.160.1) and research on the pinned `Pi` 0.86.0 floor host with the fetch-tee citation channel live (`search.annotationsHarvested=13`). The agent loop used `qwen-token-plan/qwen3.8-max`; the pipeline stages used _OpenRouter_. The suite records pass or fail, not rate-limit signals.

The native local-tarball install smoke test passes with `pi-ai` 1.5.2. The independent MCP tarball install gate first failed on Node.js 26 because its own isolation harness called the deprecated `module.register()`, which writes a warning to standard error; after the harness moved to `module.registerHooks()` the gate passes, and a separate check confirmed the new hook still rejects a module outside the installation. That change touches only the verification script, not either package. The suite logs and checksums are in `evidence/2026-11-11-0230-release-verification/live/`.

Exact-commit [release-branch CI](https://github.com/Curio-Data/pi-intelli-search/actions/runs/43195922189) passes on `2f42cfd`, an empty commit over `fe7e283` (this verification record and the install-gate fix) that restarted CI after the runs for `fe7e283` stayed queued without jobs for over 13 hours.

#### Published `0.23.0` Registry-Pin Verification (2026-11-12)

Claude Code 2.1.322 connected to the public 0.23.0 server. Codex 0.160.1 listed its enabled launcher. A separate client listed the four tools; these checks did not exercise research through either host.

Both marketplace installs used fresh profiles and a dummy key. Both hosts exposed the installed skill. The independent probe ran the exact pin in an isolated npm cache, checked the server identity and instructions, and received all four tools over stdio. Protocol messages stayed on standard output; the startup banner went to standard error.

The committed catalogues used the public pin after merge `521c7c3`; Codex launched it with `--host codex`.

At publication (10:12:33 UTC), `latest` resolved to 0.23.0. The registry supplied signed provenance. Local record: `evidence/2026-11-11-0230-release-verification/registry/`.

#### Published `0.23.0` Native Package Verification (2026-11-12)

The published native 0.23.0 package loaded in a clean installation and registered all four tools. Its README matched the release tag. The check did not run a model call.

The registry-install check ran with an isolated home and agent directory. The package loaded under Node.js and registered its session-start handler. Model registration was idempotent. The native changelog and manifest entries for extensions, skills, image and changelog were present.

Both changelogs retained their preparation date, 11 November. CI stayed queued overnight, and both packages were published on 12 November.

At publication (10:47:06 UTC), `latest` resolved to 0.23.0. The registry supplied signed provenance. The native release tag identified `db706ad`. The downloaded tarball matched the registry SHA-1: `6f5731757b8bbcf8acc057bf974a2b81adb942c4`. Local record: `evidence/2026-11-11-0230-release-verification/native-registry/`.

### 0.22.0 Candidate Verification (2026-11-09)

The local 0.22.0 suite on `Pi` 1.5.0 passed 13 of 15 scenarios in one run. The two remaining scenarios passed separately on the same tree. No single serial run passed all 15.

Merge commit `71cce34`, which both release tags identify, passes both builds, all native and standalone deterministic tests, native-contract types, generated-file checks, [_ShellCheck_](https://www.shellcheck.net/), the dependency audit (0 vulnerabilities) and both independent fresh-tarball installations. Exact-commit [release-branch CI](https://github.com/Curio-Data/pi-intelli-search/actions/runs/42606775156) passes. The first attempt of the `main` run stopped only at the unpublished-catalogue-pin guard, as designed before publication, and its re-run passed after publication.

The full paced live suite ran on `Pi` 1.5.0 and passed 13 of 15 scenarios on `71cce34`, including both credentialed plugin sessions (_Claude Code_ 2.1.319, _Codex_ 0.160.1) and research on the pinned `Pi` 0.86.0 floor host with the fetch-tee citation channel live (`search.annotationsHarvested=36`). Both other scenarios passed in isolated re-runs on the same tree; no single serial run recorded all 15 green for this release.

- **`02_cap.sh`:** in the paced run the cap case's research completed, but the check of the agent-loop model's tool arguments failed: the model did not make exactly one `intelli_research` call with `maxUrls=12`. The trace was not retained, and the default case did not run. The isolated re-run, from a copy of the script that differs only in keeping its scratch directory, passed both cases.
- **`10_config_recipes.sh`:** the paced run exceeded the runner's 1,200-second per-script limit after completing recipe R7, as R8 started, so no R8 to R10 check ran. Two agent-loop invocations in that run (R1 and R6) were stopped at the per-call timeout after their research completed; their sidecars were accepted, but the stalls used part of the scenario's time, and the log does not show why the agent loop stalled. The isolated re-run passed all eight of the scenario's recipes (R1 and R4 to R10), including R9 (large-context collation) and R10 (bounded time and spend, with the 150,000-character cap proven on a page that exceeded it), in 24 minutes, which is longer than that limit. Recipes 2 and 3 run in `08_websearch_tool.sh` and `09_sonar_pro_search.sh`, which passed in the paced suite. Neither the paced nor the isolated log records a rate-limit error, but neither captures provider retries, so rate limiting is neither shown nor excluded. A later traced investigation on 2026-11-09 (`evidence/agents/2026-11-09-post-release/`) ran scenarios 01 to 12 and 15 in three all-at-once passes and one paced pass. Scenario 10 reached the 1,200-second limit in all four. No extension or agent-loop call ended in an error stop reason and no `Retry-After` header was recorded; the slow and failed runs came from agent argument errors, repeated research, slow successful calls, timeouts, semantic collation rejection and harness defects.

The durable local witnesses are indexed in `evidence/2026-11-09-0220-release-verification/verification-receipt.md`.

#### Published `0.22.0` Registry-Pin Verification (2026-11-09)

Claude Code 2.1.319 connected to the public 0.22.0 server. Codex 0.160.1 listed its enabled launcher. A separate client listed the four tools; these checks did not exercise research through either host.

Both marketplace installs used fresh profiles and a dummy key. Both hosts exposed the installed skill. The independent probe ran the exact pin in an isolated npm cache, checked the server identity and instructions, and received all four tools over stdio. Protocol messages stayed on standard output; the startup banner went to standard error.

The first Claude Code connection check and independent launcher probe resolved the repository workspace package, not the public one. Both were repeated from outside the workspace, each with a fresh npm cache; only those repeats count as registry evidence.

At publication (11:50:36 UTC), `latest` resolved to 0.22.0. The registry supplied signed provenance.

#### Published `0.22.0` Native Package Verification (2026-11-09)

The published native 0.22.0 package loaded in a clean installation and registered all four tools. Its README matched the release tag. The check did not run a model call.

The registry-install check ran with an isolated home and agent directory. The package loaded under Node.js and registered its session-start handler. Model registration was idempotent. The native changelog and manifest entries for extensions, skills, image and changelog were present.

At publication (11:57:35 UTC), `latest` resolved to 0.22.0. The registry supplied signed provenance. The downloaded tarball matched the registry SHA-1: `6cfc169a58fd980f694a505ae1cc4899e158544a`.

### 0.21.0 Candidate Verification (2026-11-03)

Fourteen of fifteen scenarios passed together. The configuration-recipes scenario timed out and passed when run separately on the same tree. The published packages were tested separately below.

Implementation merge `b076ffe` passes both builds, all native and standalone deterministic tests, native-contract types, generated-file checks, [_ShellCheck_](https://www.shellcheck.net/), the dependency audit and both independent fresh-tarball installations. The full paced live suite passes 14 of 15 scenarios, including both credentialed plugin sessions and research on the pinned `Pi` 0.86.0 floor host with the fetch-tee citation channel live. The config-recipes scenario timed out at its slowest recipe, free-tier pacing, after the suite's quota draw and passed completely, including that recipe, in an isolated re-run on the same tree; no single serial run recorded all 15 green for this release.

The first release-branch CI run failed only the new `PI_CHANGELOG.md` drift test: its depth-1 tagless checkout re-derived post-tag evidence links as tag-pinned instead of `main`-pinned, mechanically reproduced in a tagless local clone. Final release commit `5bc5e41` sets `fetch-depth: 0` in `.github/workflows/ci.yml`, matching `.github/workflows/release.yml`. Exact-commit [release-branch CI](https://github.com/Curio-Data/pi-intelli-search/actions/runs/41631666053) passes on `5bc5e41`; the `main` runs for both release commits stopped only at the unpublished-catalogue-pin guard, as designed before publication.

The durable local witnesses are indexed in `evidence/2026-11-03-0210-release-verification/verification-receipt.md`.

#### Published `0.21.0` Registry-Pin Verification (2026-11-03)

Claude Code 2.1.317 connected to the public 0.21.0 server. Codex 0.160.1 listed its enabled launcher. A separate client listed the four tools; these checks did not exercise research through either host.

Both marketplace installs used fresh profiles and a dummy key. Both hosts exposed the installed skill. The independent probe ran the exact pin in an isolated npm cache, checked the server identity and instructions, and received all four tools over stdio. Protocol messages stayed on standard output; the startup banner went to standard error.

At publication (14:10:02 UTC), `latest` resolved to 0.21.0. The registry supplied signed provenance.

#### Published `0.21.0` Native Package Verification (2026-11-03)

The published native 0.21.0 package loaded in a clean installation and registered all four tools. Its README matched the release tag. The check did not run a model call.

The registry-install check ran with an isolated home and agent directory. The package loaded under Node.js and registered its session-start handler. Model registration was idempotent. The native changelog and manifest entries for extensions, skills, image and changelog were present.

The tarball contained the notes for the 1.5.0 Extension Updates display. This packaging check did not exercise the panel.

At publication (14:16:47 UTC), `latest` resolved to 0.21.0. The registry supplied signed provenance. The downloaded tarball matched the registry SHA-1: `e1039a5b7173729d17f392f8f50588b8d3cb36ec`.

### 0.20.0 Candidate Verification (2026-11-02)

All 15 local scenarios passed on the implementation merge, including research on the pinned minimum host. The record does not identify the main suite’s host version. Resolving `pi-ai` 1.5.0 in a separate package installation did not establish a live run on `Pi` 1.5.0.

Implementation merge `c9bc7f0` passes both builds, all native and standalone deterministic tests, native-contract types, generated-file checks, ShellCheck, dependency audits and both independent fresh-tarball installations. The native fresh consumer resolves `pi-ai@1.5.0`. All 15 mandatory scenarios in `test/run-e2e-all.sh` pass with none failed or skipped, including both credentialed plugin sessions and research on the pinned `Pi` 0.86.0 floor host. The agent loop uses native DeepSeek Flash except for the floor scenario's configured OpenRouter model.

Final release commit `eabb5d2` merges remote commit `0c39848`, which changes only download data and chart images. The build, native tests, dependency audit and scenario 01 pass again on that commit. Exact-commit [release-branch CI](https://github.com/Curio-Data/pi-intelli-search/actions/runs/41478445838) passes. Main's initial run failed only the unpublished-MCP-pin guard; [main CI](https://github.com/Curio-Data/pi-intelli-search/actions/runs/41478441179) passes after MCP publication, including that guard.

The durable local witnesses are indexed in `evidence/2026-11-02-0200-release-verification/verification-receipt.md`.

#### Published `0.20.0` Registry-Pin Verification (2026-11-02)

Claude Code 2.1.316 connected to the public 0.20.0 server. Codex 0.160.1 listed its enabled launcher. A separate client listed the four tools; these checks did not exercise research through either host.

Both marketplace installs used fresh profiles and a dummy key. Both hosts exposed the installed skill. The independent probe ran the exact pin in an isolated npm cache, checked the server identity and instructions, and received all four tools over stdio. Protocol messages stayed on standard output; the startup banner went to standard error.

At publication (16:20:21 UTC), `latest` resolved to 0.20.0. The registry supplied signed provenance.

#### Published `0.20.0` Native Package Verification (2026-11-02)

The published native 0.20.0 package loaded in a clean installation and registered all four tools. Its README matched the release tag. The check did not run a model call.

The registry-install check ran with an isolated home and agent directory. The package loaded under Node.js and registered its session-start handler. The expected source, compiled code, skill and legal files were present; tests, workflows, environment files and host peers were not bundled.

At publication (16:30:50 UTC), `latest` resolved to 0.20.0. The registry supplied signed provenance. The downloaded tarball matched the registry SHA-1: `09fa5ddd324feaf8c31d3539b46b8a71afbee677`.

### 0.19.1 Candidate Verification (2026-10-27)

Each of two serial attempts passed 14 of 15 scenarios. Every scenario passed on the final content across attempts; no single run passed all 15. This patch affected MCP only; the native package stayed at 0.19.0.

The original local evidence for this section was not retained; see [Package Release Records](#package-release-records).

Candidate `18781d1` passes exact-commit [release-branch CI](https://github.com/Curio-Data/pi-intelli-search/actions/runs/40480082522), both builds, 609 native and 59 standalone deterministic tests, native-contract types, generated-file checks, ShellCheck, dependency audits and both independent fresh-tarball installations. The native consumer resolves `pi-ai@1.4.0`. This MCP-only patch leaves the native package at `0.19.0`; no native release is required.

Two serial full-suite attempts each passed 14 of 15 scenarios. The first exposed an archive-first cache-selector defect in scenario 05 after a successful retry; the corrected index-based selector has deterministic regression coverage, and scenarios 05 and 06 then passed on the same content. The second attempt passed every scenario except 05, whose attempts produced no completed sidecar after provider extraction timeouts. Every scenario therefore has a pass on the final content, but no single serial run achieved 15 of 15. The owner accepted that evidence scope for MCP staging and directed a future paced-parallel verification design rather than another serial rerun. Local-tarball plugin scenarios 12, 13 and 14 pass on the final content, including Codex zero-configuration startup, missing-key recovery and persistent-credential research.

#### Published `0.19.1` Registry-Pin Verification (2026-10-27)

Claude Code 2.1.311 connected to the public 0.19.1 server. Codex 0.160.1 listed its enabled launcher. A separate client listed the four tools; these checks did not exercise research through either host.

Both marketplace installs used fresh profiles and a dummy key. Both hosts exposed the installed skill. The independent probe ran the exact pin in an isolated npm cache, checked the server identity and instructions, and received all four tools over stdio. Protocol messages stayed on standard output; the startup banner went to standard error.

At publication (11:38:14 UTC), `latest` resolved to 0.19.1. The registry supplied signed provenance.

### 0.19.0 Candidate Verification (2026-10-16)

All 15 scenarios passed on the local candidate and again on the merged runtime, including native research on the minimum host and both credentialed plugin sessions. These checks preceded installation of the published packages.

The original local evidence for this section was not retained; see [Package Release Records](#package-release-records).

All 15 mandatory scenarios in `test/run-e2e-all.sh` pass on candidate `af7bf41`, with none failed or skipped, including research on the pinned `Pi` 0.86.0 floor host (fetch-tee citation recovery live, `search.annotationsHarvested=18`) and both credentialed plugin sessions. An earlier full paced run on `29f97ee` also passed 15 of 15; the candidate commit differs by the two-reviewer findings below. Both builds, native (607) and standalone (46) tests, native-contract types, generated-file checks and the dependency audit pass. The source also type-checks against the shipped `Pi` 1.3.0 declarations. Both fresh-tarball gates pass on the final tree: the standalone production install and the native local-tarball install, which resolves `pi-ai@1.3.0` as the peer.

A two-reviewer pass ran on the branch before this verification, spawned through herdr with provenance checked from the session files: code review by [_Claude Code_](https://code.claude.com) (Opus 5.5) and prose review by `pi/openai-codex/gpt-6.1-sol`. The applied findings are in `af7bf41` (word-bounded status codes, retained busy phrasings, the fixture parity gate, and corrections to the changelog, compatibility and architecture prose). At that candidate checkpoint, publication and registry-pin verification remained pending; the completed publication checks are recorded below.

On 2026-10-17, all 15 mandatory scenarios pass again on merged commit `129114f`, with none failed or skipped. Its executable source, tests, scripts and manifests are unchanged from `af7bf41`. Both builds, all deterministic tests, generated-file checks, the dependency audit and both independent fresh-tarball installations also pass on the merged commit. The native consumer resolves `pi-ai@1.3.0`. Exact-commit [release-branch CI](https://github.com/Curio-Data/pi-intelli-search/actions/runs/39024508290) passes, including the native-contract type check and [_ShellCheck_](https://www.shellcheck.net/). Before MCP publication, main's initial run stopped at the unpublished-MCP-pin guard and skipped the remaining steps; the same commit passes those steps in release-branch CI.

#### Published `0.19.0` Registry-Pin Verification (2026-10-17)

Claude Code 2.1.302 connected to the public 0.19.0 server. Codex 0.160.1 listed its enabled launcher. A separate client listed the four tools; these checks did not exercise research through either host.

Both marketplace installs used fresh profiles and a dummy key. Both hosts exposed the installed skill. The independent probe ran the exact pin in an isolated npm cache, checked the server identity and instructions, and received all four tools over stdio. Protocol messages stayed on standard output; the startup banner went to standard error.

The probe also confirmed the research schema retained a minimum `maxUrls` of 1 and a described default of 10.

At publication (20:02:39 UTC), `latest` resolved to 0.19.0. The registry supplied signed provenance.

#### Published `0.19.0` Native Package Verification (2026-10-17)

The published native 0.19.0 package loaded in a clean installation and registered all four tools. Its README matched the release tag. The check did not run a model call.

The registry-install check ran with an isolated home and agent directory. The package loaded under Node.js and registered its session-start handler. The expected source, compiled code, skill and legal files were present; tests, workflows, environment files and host peers were not bundled.

At publication (20:18:44 UTC), `latest` resolved to 0.19.0. The registry supplied signed provenance.

### 0.18.0 Candidate Verification (2026-10-13)

The final candidate passed all 15 scenarios on `Pi` 1.2.0, including the minimum-host scenario on its separate 0.86.0 installation. An earlier run failed a test of the host’s raw arguments; correcting that assertion required no runtime change.

The original local evidence for this section was not retained; see [Package Release Records](#package-release-records).

All 15 mandatory scenarios in `test/run-e2e-all.sh` pass on candidate `5e74f96`, with none failed or skipped. The shipped runtime matches merge `879f6ee`; the intervening changes correct documentation and a test assertion. Both builds, native and standalone tests, native-contract types, generated-file checks, ShellCheck and the dependency audit pass. Both independent fresh-tarball installation gates passed on the merged runtime. [Exact-commit release-branch CI](https://github.com/Curio-Data/pi-intelli-search/actions/runs/38401566708) also passes. At that verification, main's CI failed only the unchanged unpublished-MCP-pin guard and neither candidate package was public.

| Surface | Observed Evidence | Limit |
|---|---|---|
| Native Current Host | `Pi` 1.2.0: all native scenarios and standalone research through its MCP client pass | Pipeline completion is not factual-answer validation |
| Native Floor Host | `Pi` 0.86.0: completed research, one search link, 11 recovered citations and nonempty synthesis | One floor-host scenario, not every setting |
| Claude Code | 2.1.296, requested model `sonnet`: all four routing/skill cases pass, including model-visible answers and completed comparison research | Local-tarball class; `Bash` is removed for controlled routing |
| Codex CLI | 0.160.1: completed plugin research and `mcp` cache identity through the dedicated profile | Local-tarball class, not registry-pin research |
| Page Budget | Scenario 02 passes with an explicit cap request and no default override, accepting absent or null raw `maxUrls`; fetched-page counts remain within the configured budget | The live count alone does not distinguish clamping from a short search result list |

The initial paced run had 14 passes and one failure: the default-budget assertion rejected a raw `maxUrls: null`. A captured retry reproduced it. The host emits raw tool arguments before removing optional nulls during validation; null therefore represents no override in this test. The corrected assertion retains exact cap arguments and rejects explicit default overrides, wrong types, missing calls and duplicate calls. Deterministic regression coverage and independent code review pass, followed by the complete fresh suite above. This is a test correction, not a runtime change.

In this suite the agent loop uses native DeepSeek Flash, except for the floor scenario's configured OpenRouter model; pipeline roles retain each scenario's configuration. Both credentialed plugin checks confirm the operator's credentials were untouched. At candidate verification, registry-pin installation remained a post-publication gate; its completed checks are recorded below. Later release-preparation commits need their own exact-commit CI result.

#### Published `0.18.0` Registry-Pin Verification (2026-10-13)

Claude Code 2.1.296 connected to the public 0.18.0 server. Codex 0.160.1 listed its enabled launcher. A separate client listed the four tools; these checks did not exercise research through either host.

Both marketplace installs used fresh profiles and a dummy key. Both hosts exposed the installed skill. The independent probe ran the exact pin in an isolated npm cache, checked the server identity and instructions, and received all four tools over stdio. Protocol messages stayed on standard output; the startup banner went to standard error.

The probe also checked the new `maxUrls` minimum and the corrected default description. The obsolete `alpha` registry tag had been removed; the old alpha remained selectable by version.

At publication (13:58:45 UTC), `latest` resolved to 0.18.0. The registry supplied signed provenance.

#### Published `0.18.0` Native Package Verification (2026-10-13)

The published native 0.18.0 package loaded in a clean installation and registered all four tools. Its README matched the release tag. The check did not run a model call.

The registry-install check ran with an isolated home and agent directory. The package loaded under Node.js and registered its session-start handler. The expected source, compiled code, skill and legal files were present; tests, workflows, environment files and host peers were not bundled.

At publication (15:01:42 UTC), `latest` resolved to 0.18.0. The registry supplied signed provenance.

<a id="current-candidate-verification"></a>
<a id="floor-modernisation-verification"></a>
### 0.17.0 Candidate: Minimum `Pi` Host 0.86.0 (2026-10-08)

All 15 scenarios passed on merged commit `99fea6f`, including native research on the new minimum `Pi` version, 0.86.0. That host exercised the older method for recovering citations. It did not test every setting.

The original local evidence for this section was not retained; see [Package Release Records](#package-release-records).

The floor-modernisation generation merged to `main` at `99fea6f`. All 15 mandatory scenarios in `test/run-e2e-all.sh` passed on that commit on 2026-10-08, with none failed or skipped. Both packages in that generation are published. MCP registry-pin checks and native registry installation pass. The targeted implementation checks above remain separate from this merged-tree verification.

| Surface | Candidate Evidence | Remaining Limit |
|---|---|---|
| Native Floor Host | Pinned `Pi` 0.86.0: scenario 15 passes on `99fea6f`, with completed research, one search link, 43 recovered citations and non-empty synthesis through fetch-tee recovery | Floor-host coverage is one native scenario, not every setting or plugin route; it does not establish strict domain filtering |
| Native Host at That Verification | `Pi` 1.1.0: native scenarios and real research through the MCP client pass in the full suite | Does not independently establish interactive duration rendering or each metadata consumer |
| Claude Code | 2.1.294, Sonnet 5.5: all four scenario 13 cases pass, including model-visible factual answers, automatic and explicit skill loading, and completed comparison research | Local-tarball class; `Bash` is removed for controlled routing, not an unrestricted-shell evaluation |
| Codex CLI | 0.160.1: scenario 14 passes with a completed research tool call and `mcp` sidecar through the dedicated profile | Local-tarball class, not registry-pin research |
| Deterministic Gates | Both builds, native and standalone tests, native-contract types, generated gates, ShellCheck and dependency audit pass on `99fea6f` | Later release-preparation commits require exact-commit CI |
| Full Paced Live Suite | All mandatory scenarios pass on `99fea6f`, including credential-free plugin installation and the floor host | Local candidate execution; pipeline output checks do not establish factual accuracy |
| Packaging | Both independent fresh-tarball installs pass on `99fea6f`; native consumer installation resolves pi-ai 1.1.0 | Installation and runtime loading, not live research through the published native package |
| Registry Pins | The launchers at `mcp-v0.17.0` resolve the published package; the clean-profile checks below apply to that tag | Installation, skill discovery, connection and protocol checks, not full registry-pin research |

The native agent loop used [_DeepSeek Flash_](https://www.deepseek.com) except for the floor scenario's configured [_OpenRouter_](https://openrouter.ai) model; pipeline roles retained each scenario's model configuration. Both credentialed host checks confirmed the operator's credential files were untouched.

#### Published `0.17.0` Registry-Pin Verification (2026-10-08)

Claude Code 2.1.294 connected to the public 0.17.0 server. Codex 0.160.1 listed its enabled launcher. A separate client listed the four tools; these checks did not exercise research through either host.

Both marketplace installs used fresh profiles and a dummy key. Both hosts exposed the installed skill. The independent probe ran the exact pin in an isolated npm cache, checked the server identity and instructions, and received all four tools over stdio. Protocol messages stayed on standard output; the startup banner went to standard error.

At publication (11:30:26 UTC), `latest` resolved to 0.17.0. The registry supplied signed provenance.

#### Published `0.17.0` Native Package Verification (2026-10-08)

The published native 0.17.0 package loaded in a clean installation and registered all four tools. Its README matched the release tag. The check did not run a model call.

The registry-install check ran with an isolated home and agent directory. The package loaded under Node.js and registered its session-start handler. The expected source, compiled code, skill and legal files were present; tests, workflows, environment files and host peers were not bundled.

At publication (11:52:19 UTC), `latest` resolved to 0.17.0. The registry supplied signed provenance.

<a id="provenance-generation-verification"></a>
### 0.16.0 Candidate: Source References and Saved Evidence (2026-10-07)

All mandatory scenarios passed on the merged 0.16.0 tree with `Pi` 1.0.4. The provenance checks matched inventory entries to saved extractions and sources; they did not check the truth of every synthesis claim.

The original local evidence for this section was not retained; see [Package Release Records](#package-release-records).

The provenance correction passed that generation's local verification. Local-tarball checks do not establish registry availability. The provenance-generation MCP package is published; [the registry-pin verification below](#published-0160-registry-pin-verification-2026-10-08) records independent installation of the launchers committed at that release.

| Surface | Recorded Evidence | Remaining Limit |
|---|---|---|
| Native Host | `Pi` 1.0.4: complete paced suite on merged commit `5605a2a` passes on 2026-10-07 | Local candidate execution, not installation of the published native candidate |
| MCP Host | Real standalone research through `Pi`'s MCP client; completed `mcp` identity and cache; published registry-pin installation and protocol checks below | Full registry-pin research remains unverified |
| Output Budget | The paired non-reasoning collation check passes, including its tight limit | It establishes the configured size comparison, not a fixed result length including inventories |
| Claude Code | 2.1.293: neutral factual lookup, automatic and explicit skill invocation, and comparison research pass against the local tarball with Opus 5.5 during implementation and Sonnet 5.5 in the full release suite | `Bash` is removed for controlled routing; other host tools remain exposed. This is not an unrestricted-shell evaluation or a guarantee across models |
| Provenance | Comparison inventories independently match extraction counts; every listed file exists and its source header matches | Reference consistency is not factual accuracy or claim-level grounding |
| Deterministic and Packaging | Both builds, all tests, frozen native contracts, generated gates, audit and both independent tarball installs pass; implementation CI is linked from Release Readiness | Require exact-commit CI again for later edits |
| Codex Plugin | 0.160.1: scenario 14 passes on 2026-10-07 with the dedicated profile, completed research and `mcp` sidecar | Local-tarball class, not current-candidate registry-pin research |

The full paced runner completed on merged commit `5605a2a` on 2026-10-07 with every mandatory scenario passing and none failed or skipped. Pipeline models retain each scenario's configuration; the `Pi` agent loop used native DeepSeek Flash. Both independent fresh-install gates passed, including native resolution of pi-ai 1.1.0 after a transient upstream tarball 404. Exact-commit CI must validate subsequent release-preparation edits.

<a id="published-native-package-verification-2026-10-08"></a>
#### Published `0.16.0` Native Package Verification (2026-10-08)

The published native 0.16.0 package loaded in a clean installation and registered all four tools. Its README matched the release tag. The check did not run a model call.

The registry-install check ran with an isolated home and agent directory. The package loaded under Node.js and registered its session-start handler. The expected source, compiled code, skill and legal files were present; tests, workflows, environment files and host peers were not bundled.

At publication (07:41:48 UTC), `latest` resolved to 0.16.0. The registry supplied signed provenance.

#### Published `0.16.0` Registry-Pin Verification (2026-10-08)

Claude Code 2.1.293 connected to the public 0.16.0 server. Codex 0.160.1 listed its enabled launcher. A separate client listed the four tools; these checks did not exercise research through either host.

Both marketplace installs used fresh profiles and a dummy key. Both hosts exposed the installed skill. The independent probe ran the exact pin in an isolated npm cache, checked the server identity and instructions, and received all four tools over stdio. Protocol messages stayed on standard output; the startup banner went to standard error.

The initial direct probe rejected the expected standard-error startup banner. After the assertion was corrected, the probe passed without a change to the package.

At publication (07:27:25 UTC), `latest` resolved to 0.16.0. The registry supplied signed provenance.

<a id="release-candidate-verification"></a>
### 0.15.0 Candidate Verification (2026-10-06 and 2026-10-07)

The merged 0.15.0 tree passed 14 of 14 scenarios with no skips. In a local Claude Code plugin session the host model received the research summary and cache appendix, closing the earlier missing-answer finding. Public installation was a separate test.

This section records the stable generation preceding the provenance corrections, not the later floor-modernisation generation. The table records paced live verification of the 2026-10-06 candidate commits. The full paced suite subsequently completed on the merged `main` tree (2026-10-07: 14 scenarios, 0 failed, 0 skipped) before either package was staged.

| Surface | Observed Evidence |
|---|---|
| Native host | `Pi` 1.0.4: primary live research and the native scenarios pass; fresh tarball loading also resolves pi-ai 1.0.4 |
| Standalone package | Build, protocol/operation tests and independent production install pass on Node.js v24.19.0, Linux x86-64 |
| Fetch dependencies | Defuddle 0.19.4 and mathml-to-latex 1.8.0 with externally loaded xmldom 0.9.12; full dependency audit reports no advisories |
| Claude Code | 2.1.291: local-tarball installation and real research pass; the session's model-visible result contains the summary and cache appendix, closing F2's missing-answer observation |
| Codex CLI | 0.144.5: local-tarball installation, generated skill discovery and credentialed research pass |

Paced live scenario history:

1. Scenarios 1 to 4 and 6 to 9 passed before an interruption during scenario 10.
2. Scenario 5 failed the non-empty-summary gate with a reasoning model at a 200-token cap; it was corrected to use the same non-reasoning collation model in both comparisons and passed on rerun with visible synthesis.
3. Scenarios 10 to 14 completed in a paced continuation. One configuration recipe passed on retry after a timeout.
4. The initial scenario 12 assertion still matched an old skill description; it was corrected to match the generated description and rerun successfully.

No mandatory host check was skipped. This was the 0.15.0 candidate. For the later minimum-host changes, see [Floor-Modernisation Verification](#floor-modernisation-verification); the package manifests in a current checkout do not identify either historical test. Repaired-configuration recovery is covered by deterministic CLI and protocol tests; the host's historical authentication-cache expiry was not retimed.

#### Published `0.15.0` Registry-Pin Verification (2026-10-07)

Claude Code 2.1.292 connected to the public 0.15.0 server. Codex 0.160.1 listed its enabled launcher. A separate client listed the four tools; these checks did not exercise research through either host.

Both marketplace installs used clean profiles and a dummy key. The Codex cache was at version 0.15.0. With an explicitly selected but missing configuration file, the direct probe still connected and received a configuration error on a tool call. The credentialed Claude Code and Codex scenarios passed separately on 7 October with local tarballs, including Codex 0.160.1. The preceding 6 October candidate record used Codex 0.144.5.

At 15:47 UTC the registry’s `latest` tag moved to `0.15.0`.
