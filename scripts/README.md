# Scripts

Developer and operator tools for `intelli-search`: download charts, local usage analysis and generated host plugins. These scripts are not part of the published npm package.

## `plot-downloads.mts`

Renders the weekly npm download chart in `README.md` as a hand-drawn-style stacked Scalable Vector Graphics (SVG) image in light and dark themes, using [_rough.js_](https://roughjs.com). From bottom to top, each bar stacks weekly downloads of the native extension, MCP server and DeepSeek Harness bundle. The bundle's segment is green. A bundle installation can also download the server; both registry downloads count, without adjustment. Explicit seeds make rendering byte-identical for unchanged data and rendering inputs.

Run directly with [_Node.js_](https://nodejs.org/) 22.18 or later; type stripping requires no build step:

```bash
node scripts/plot-downloads.mts              # fetch new data, render SVGs
node scripts/plot-downloads.mts --offline    # render from cache, no network
npm run chart                                # same as the first command
```

### Inputs and Outputs

| Path | Role |
|---|---|
| `data/downloads.json` | Daily download cache, native package (committed) |
| `data/downloads-mcp.json` | Daily download cache, MCP package (committed) |
| `data/downloads-dsh.json` | Daily download cache, DeepSeek Harness package (committed) |
| `docs/images/downloads-light.svg` | Light-theme chart (committed) |
| `docs/images/downloads-dark.svg` | Dark-theme chart (committed) |

The script fetches the gap between the cache and the last complete day from the npm downloads application programming interface (API), so accumulated history does not require a query beyond the 18-month ceiling. An online refresh also re-fetches the final three cached days, when the cache holds that many, and overwrites their cached values, because npm computes a day's downloads shortly after UTC midnight and can revise recent days; without the trailing window a provisional value would be frozen by the cache. A weekly [_GitHub_](https://github.com) Action (`.github/workflows/downloads-chart.yml`) runs every Monday and commits when the cached data or the rendered output changes. Only complete Monday-to-Sunday weeks are drawn. For each package's launch week, the days before publication count as zero; every day from publication through Sunday must have a recorded count. Later weeks require all seven daily counts.

On 2026-10-13 the live API returned 612 downloads for the MCP package over 2026-10-05 through 2026-10-11. The operator reported approximately 300 on the `npmjs.com` package page; its reporting window and refresh basis were not captured, so these figures do not establish a difference in counting rules. The live service and committed caches also have distinct refresh times: caches can lag until the next refresh.

[npm's counting documentation](https://blog.npmjs.org/post/92574016600/numeric-precision-matters-how-npm-download-counts-work.html) describes the totals as naïve by design: every served package tarball counts, including automation and mirrors. Verification runs that fetch a published tarball from the registry (registry-pin plugin checks, registry installation gates) count toward release-week totals; local-tarball gates do not, because no registry tarball is served. Interpret bars as relative uptake, not unique-user counts.

### Deterministic Rendering

Every rough.js call passes an explicit integer `seed`. Unseeded calls redraw the scribble on every run, changing SVG files in Git even when the numbers are unchanged and defeating the workflow's commit-if-changed guard.

## `analyze-sessions.sh`

Parses local `Pi` host-session logs and the research cache. It requires no API keys or network access and computes results from the selected local inputs.

### Usage

The analyser writes its intermediate files, including aggregated sidecars and batch records, to the temporary directory. On a host with confidential caches, set `TMPDIR` to an existing private directory on the encrypted drive before running it. `SEARCH_ROOTS` selects the cache roots to include; the session-directory argument selects session logs, not cache roots.

```bash
scripts/analyze-sessions.sh                    # default (~/.pi/agent/sessions)
scripts/analyze-sessions.sh /path/to/sessions  # explicit session dir
PI_SESSIONS_DIR=/path scripts/analyze-sessions.sh
```

### Requirements

- `jq` (required)
- `fd` (preferred; falls back to `find`)
- `rg` is not required by this script

### Reported Metrics

| Section | Metric |
|---|---|
| 1 | Total tool calls by name, across selected host sessions |
| 2 | `intelli_*` breakdown and share of all tool calls |
| 3 | Per-project `intelli_*` usage (rolls up nested subagent sessions) |
| 4 | `intelli_*` and legacy `web_*` calls grouped by the month in the session file name (dated file names only) |
| 5 | Follow-up host sessions (2+ `intelli_research` calls) |
| 6 | Adoption rate: host sessions using any `intelli_*` tool |
| 7 | Tool calls mentioning a `.search/` path in their arguments, a proxy for cache consultation |
| 8 | Searches listed per project index (from `.index.json`) |
| 9 | Telemetry sidecars (`meta.json`): run outcomes, fetch and extraction totals, extraction-budget diagnostics, available extraction routes, degraded cache judges, fetch-variant winners, search retries and cache-suggest hits |
| 10 | Batch records (`batch-meta.json`): mode, size, outcomes, durations and expansion merge statistics; page overlap from the entry sidecars |

Section 10 groups expansion records by merge outcome. For attempted merges it gives the number of recorded observations and mean duration (milliseconds) and input size (characters); output size (characters of the accepted summary) is given for completed merges only, because a rejected or failed merge records `0` there whatever its candidates contained. Skipped merges have their own outcome count; they and records with no merge data do not contribute timing or size observations. A recorded zero counts; a missing field does not.

Section 10 excludes a `kind: "batch"` record whose `entries` is not a non-empty array from its batch-record statistics, because the duration and entry statistics read that array. If any are excluded, the `excluded batch records without entries` line gives their total. The whole-second batch and slowest-entry lines use zero for missing durations; they do not distinguish missing timing from a measured duration below one second. With no batch-record path or no parsed sidecar, the script omits the overlap section. When batch aggregation completes and parsed sidecars are available, it reports overlap from the entry sidecars that carry a batch identifier and fetch URLs, counting each entry position once per batch, independently of which batch records pass the filter. It says so when no entry sidecar carries fetch URLs; a numerical zero means that the measured entries shared no URL. A path found under two overlapping search roots is listed once.

Section 9 adds `truncatedExtractions`, `budgetExhaustedFailures` and `otherFailures` by summing the corresponding extraction fields across parsed sidecars. These count extractions, not runs. `runsRecordingProvider` counts sidecars with `stages.extract.provider`; `providers` groups those sidecars by their recorded extraction route, not by individual model call. Cache-judge degradation counts sidecars whose `stages.cacheSuggest.degraded` is `true`. Synthesis truncation and synthesis routes are not aggregated.

The script substitutes zero for absent numeric diagnostic fields. Older records, unreached stages and unavailable usage therefore contribute no recorded events, not proof that no failure or truncation occurred. Route labels are optional and cannot attribute every failed page to a provider. Interpret these totals over the selected sidecars, including numbered archives and failed-attempt sidecars under `attempts/`, rather than as an incidence rate for all research calls. In 0.22.0, a repeat that preserved an earlier successful report could replace that report's sidecar; from 0.23.0 the failed attempt's sidecar is stored separately under `attempts/`, so totals that span that change count different sets of records. See [Telemetry Sidecar](../docs/ARCHITECTURE.md#telemetry-sidecar) for field definitions.

### Environment

- `SEARCH_ROOTS` (optional): space-separated roots to scan for `.search/` caches. Defaults to `$HOME /srv /home`.

### Provenance

An early version of this script produced the historical headline numbers. A new run recomputes metrics over the selected logs and cache; mutable inputs and session-log inference limits prevent a claim of exact historical reproduction without a frozen input population.

## `generate-plugin-bundles.mjs`

Generates the [_Claude Code_](https://code.claude.com/docs/en/plugins), [_Codex_](https://developers.openai.com/codex/plugins) and [_DeepSeek Harness_](https://github.com/deepseek-ai/deepseek-harness) bundles (`plugins/`) plus both repository marketplace catalogues (`.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`) from the canonical root `README.md`, `guidance/`, `scripts/dsh-host-metadata.mjs`, the remaining registrar and icon templates in `scripts/templates/dsh/` and the version in `packages/mcp/package.json`. The dsh bundle is a publishable npm package (`plugins/dsh`, `@curio-data/dsh-intelli-search`) rather than a marketplace entry: dsh installs it directly by package name. This script is the sole writer of `plugins/dsh/README.md`, using the same derivation as `dsh.README.md`; no independent dsh README template remains. Run `npm run generate:readmes` before `npm run generate:plugins` after a canonical documentation, metadata, Model Context Protocol (MCP) package version or guidance change, and never hand-edit generated files.

```bash
npm run generate:readmes   # derive native, MCP and dsh package README previews
npm run generate:plugins   # rewrite the committed tree (registry launchers)
npm run check:readmes      # package README drift gate
npm run check:plugins      # plugin and marketplace drift gate
node scripts/check-dsh-readme-links.mjs  # candidate dsh link receipt
```

The dsh preview and registry bundle README are byte-identical. `scripts/check-dsh-readme-links.mjs` checks absolute links and Markdown anchors without network access: candidate mode reads the working tree after `generate:plugins`, while `--ref mcp-vX.Y.Z` reads the tagged Git objects and `--main-ref` selects the evidence ref, defaulting to `origin/main`. Fetch before the candidate check so the evidence ref is current, and retain the printed receipt.

Pre-publication install tests use tarball mode. Generated launchers run a vendored installation of the packed tarball rather than the registry pin:

```bash
node scripts/generate-plugin-bundles.mjs --mode tarball \
  --output /path/to/scratch --codex-vendor-dir /path/to/scratch/plugins/codex/vendor
```

Codex and dsh perform no path expansion in plugin MCP configuration, so tarball mode embeds absolute vendor directories at generation time: Codex's from `--codex-vendor-dir`, and dsh's derived from `--output` as `/path/to/scratch/plugins/dsh/vendor` (install the packed tarball there before installing the bundle). Claude Code resolves `${CLAUDE_PLUGIN_ROOT}` at launch.

The generated dsh payload is `package.json` (manifest version 1, exact MCP version pin, Node.js `>=24.9.0` floor, declared `engines.dsh` range; see [Compatibility](../docs/COMPATIBILITY.md#deepseek-harness-evidence-and-limits) for tested versions), `cordis.patch.yml` (bridge row with `serverName: intelli`, ten-minute call limit and the environment-layer key expression, plus the skill-registrar row), `index.js` (the registrar), `skills/intelli-search/SKILL.md`, `locale/en.json` and `locale/zh.json`, `icon.svg`, `README.md` and `LICENSE`. A tarball-mode manifest additionally lists `vendor/**` so a local installation retains the vendored server; the registry manifest omits it.

This command generates bundles only; it does not build, pack, vendor-install or install them into a host.

The tested full installation flow is [`test/e2e/12_plugin_bundles.sh`](../test/e2e/12_plugin_bundles.sh): build and pack the MCP workspace, generate local bundles, install the tarball into the Claude Code and Codex vendor directories, then install the marketplaces into isolated host profiles and check connection and skill discovery. It uses dummy credentials, not a copied operator credential store. Set `TMPDIR` beneath the repository's gitignored `.tmp/` on encrypted hosts before running it. Credentialed research is a separate check in scenarios 13 and 14; see [Compatibility](../docs/COMPATIBILITY.md#host-plugins) for evidence classes and limits.

The dsh host flow is [`test/e2e/18_dsh_plugin.sh`](../test/e2e/18_dsh_plugin.sh): it is credential-free, making no provider call, and verifies the local-tarball bundle on an isolated dsh host through installation, exact tool registration, skill loading, dummy credential delivery, both workspace guards, and removal plus reinstallation. It requires a host within the bundle's declared range and an isolated pnpm, prepared as described in [Environment and Isolation](../docs/plans/dsh-host/PLAN.md#environment-and-isolation), with `DSH_BIN` and the pnpm `PATH` exported before either suite runner starts; both runners fail the suite when it skips.

[`scripts/verify-dsh-setup.sh`](verify-dsh-setup.sh) executes the documented standard-input setup against a local server tarball with an invented dummy key, including exact success output, credential permissions, environment precedence, both configuration-check forms, custom `apiKeyFile` preservation, relative-XDG fallback and redaction. [`scripts/verify-dsh-lifecycle.sh`](verify-dsh-lifecycle.sh) repeats the profile installation, configuration, tool and skill discovery, launched-server XDG and dummy-key delivery, removal and reinstallation checks on an isolated real host. Its observer records environment presence without printing credential values. Both helpers isolate home, XDG and package caches under repository scratch and accept the documented host or package substitutions.

[`test/e2e/20_dsh_setup_pipeline.sh`](../test/e2e/20_dsh_setup_pipeline.sh) is the standing credential-free setup-pipeline scenario in both suite runners. It needs neither a dsh host nor pnpm and makes no provider call.

[`test/e2e/19_dsh_credentialed.sh`](../test/e2e/19_dsh_credentialed.sh) is an opt-in live check, not part of either suite runner. Obtain approval for two searches and one three-page research request before each run. With Node.js 24.9 or later (tested on 24.19.0) and isolated pnpm on `PATH`, set `DSH_BIN` to the isolated `0.2.2-rc.1` host and run `S19_APPROVED=yes ./test/e2e/19_dsh_credentialed.sh`. It reads only `DEEPSEEK_API_KEY` (host model) and `OPENROUTER_API_KEY` (pipeline) from the private `.env` at the root of the tree containing the script. It ignores inherited values of both variables. Each fresh headless session gets one permitted operation. The script checks both credential routes and the completed report under the isolated launch project. It stops on failure without a paid retry. Evidence promotion is manual. Keep raw sessions private in repository scratch. The main checkout's `evidence/2026-11-22-dsh-host/verification-receipt.md` names the retained files. Scan the selected summaries, sidecar and inventory for both actual keys without printing them, then copy only those files and verify their SHA-256 checksums.

## `generate-tlds.mjs`

Refreshes the ASCII delegated top-level domain set in `src/core/tlds.ts`, which the research search stage uses to reject filenames and identifiers that look like protocol-less domains. The script reads a downloaded copy of the [_Internet Assigned Numbers Authority_ (IANA)](https://www.iana.org/domains/root) root zone list and makes no network request:

```bash
curl -sS -o .tmp/tlds.txt https://data.iana.org/TLD/tlds-alpha-by-domain.txt
node scripts/generate-tlds.mjs .tmp/tlds.txt          # rewrite the set
node scripts/generate-tlds.mjs --check .tmp/tlds.txt  # exit 1 on drift
```

It rewrites only the version line and the delegated-TLD literal. The `FILE_EXTENSION_TLDS` policy in the same file is maintained by hand and must stay a subset of the delegated set, which `test/util.test.ts` checks. Run the check before a release.

## `spike-super-collation.mjs`

Phase 0 spike for the batch research proposal (`docs/proposals/BATCH-RESEARCH.md`). It reads two or more cached research folders, renumbers each report's `[S<n>]` source identifiers into one series deduplicated by URL, and sends the summaries to the collation model in one call. It writes `input.json`, `output.md` and `metrics.json` (size, usage, duration, route and a citation audit) to the output directory. It makes one live OpenRouter call per run and is never run by the test suite.

```bash
node scripts/spike-super-collation.mjs --out evidence/agents/<run>/run-1 \
  .search/<folder-a> .search/<folder-b> .search/<folder-c>
```

`--model` (default `minimax/minimax-m3`) and `--max-tokens` (default 16000) override the call. The key comes from `OPENROUTER_API_KEY` or the `openrouter` entry of `auth.json` in `PI_CODING_AGENT_DIR` (default `~/.pi/agent/`), and is never printed. Reports written before source identifiers were introduced have no source table and are rejected. The citation audit is a historical heuristic: it counts standalone `[S<n>]` groups only, and the renumbering also rewrites a bare `S<n>` such as "Amazon S3" when that identifier exists. The shipped merge uses the stricter rules in `src/core/operations/batch-merge.ts`.

## `dispatch-release.mjs`

Starts the staging workflow (`.github/workflows/release.yml`) on GitHub for one approved package tag from the maintainer's checkout. It does nothing else: it never publishes, stages, approves, creates a GitHub Release, pushes or writes a tag, and the staged package still needs the owner's approval on npmjs.com. Run it from a checkout whose `HEAD` is the approved commit, with the full SHA the approval names:

```bash
TAG=pi-vX.Y.Z
COMMIT=<the full approved commit SHA>
node scripts/dispatch-release.mjs "$TAG" "$COMMIT" --check   # verify only; sends no request
node scripts/dispatch-release.mjs "$TAG" "$COMMIT"           # dispatch once and report the run
```

`--check` sends no request, but it does read GitHub and runs `git fetch` for `origin main` and the CI branch. Every GitHub query and the request are bound to the repository that `origin` names, whatever `GH_REPO` or a fork remote would imply.

Before any request the command does three things, in this order.

1. **Identity.** The tag is `pi-vX.Y.Z`, `mcp-vX.Y.Z` or `dsh-vX.Y.Z`; branch names, commit SHAs and the historical unprefixed `vX.Y.Z` tags are refused. The tag exists on `origin` (an annotated tag is read by its peeled commit) and points at the approved commit.
2. **Reconciliation, from any checkout.** Earlier dispatch runs for this event, tag and commit are listed; native, MCP and dsh tags can share one commit, so a run matches by its tag or by the workflow's run name. A run still in progress, one that succeeded or staged in any attempt, and one whose Stage publish step ended any way but skipped are reported with their URL and nothing is sent; in the last case the package may already be staged, and the command says to check npmjs.com. A run named by this host's receipt is checked directly, because a listing can lag. A full page of runs is not treated as evidence that nothing earlier exists. This host's own unresolved request (sent but never identified) is reported before any listed failure, and `--retry` is required to send again.
3. **Checks needed only for a new request.** `HEAD` is the approved commit; the package manifest at the commit carries the tag's version and the selected package's name; `release.yml` at the tag and on `main` starts on `workflow_dispatch`; GitHub lists that workflow as active; the newest push run of `ci.yml` for the exact commit on `main` or a `release/**` branch succeeded and the commit is on that branch's fetched tip; a native tag shares its minor version with the MCP manifest; and a dsh tag has its exact MCP version on the public npm registry, queried explicitly rather than through ambient npm configuration.

The command then sends exactly one `gh workflow run release.yml --ref <tag>` request with the tag and commit as inputs, after recording the request in `evidence/release-dispatch/<tag>.<commit>.json` under the main checkout, whichever linked worktree runs it. It reports the run `gh` prints, once that run is verified as this dispatch's, or polls the listing for `--wait` seconds (default 120); exactly one new matching run is accepted, and two are reported as unconfirmed rather than guessed. A request whose run is not identified is reported as unconfirmed and never repeated automatically; the receipt makes a later invocation refuse a blind repeat until `--retry` is given after the Actions page has been checked. GitHub's own 4xx refusal is reported as a refusal with no run; any other failure of the request is reconciled with the listing like an unconfirmed dispatch.

| Exit code | Verdict | Meaning |
|---|---|---|
| 0 | `CONFIRMED` | Run identified, or eligible with `--check` |
| 1 | `REFUSED` | Rejected before any request was sent, or GitHub refused the request |
| 2 | `UNCONFIRMED` | Request sent; its run was not identified within the wait |
| 3 | `ALREADY DISPATCHED` | A run, a staged or an unknown stage state already exists for this tag and commit; nothing sent |
| 4 | `UNRESOLVED` | An earlier request from this host is not resolved; nothing sent without `--retry` |

The hosted workflow repeats the tag, commit, CI and duplicate checks and remains the authority on what is staged. It refuses a re-run after the first attempt, because a re-run keeps the run ID and would skip the host's check of whether an earlier attempt already staged. The decision logic is [`lib/release-dispatch.mjs`](lib/release-dispatch.mjs), with every Git, `gh` and npm call injected. `test/release-dispatch.test.ts` runs the workflow's dispatch steps with a stubbed `gh` in `test/fixtures/release-dispatch/` (including a parity check of the CI selection against the workflow's own `jq` filter), the decision logic with injected commands, and this command against a temporary Git repository whose GitHub `origin` is routed locally. It makes no network call and stages nothing. A production dispatch, a new release tag and the full live suite need separate approval.

## Live E2E Runs

[`test/run-e2e-all.sh`](../test/run-e2e-all.sh) runs the live suite. Unless `E2E_SKIP_BUILD=1`, it builds both packages once. In the default parallel mode it starts every scenario at once, each with its own `TMPDIR` and log under `$TMPDIR/run-<timestamp>-<pid>/`, and the summary prints each scenario's outcome and the last lines of every failing log. Sequential mode runs one scenario at a time in the shared `TMPDIR` and streams its output to the terminal, writing no suite log. `TMPDIR` defaults to the repository's `.tmp/e2e/` when unset or empty; on an encrypted host, leave it unset or point it under the repository's `.tmp/`.

Scenario 14 resets the dedicated Codex test profile on each run: it keeps the login and the lock file but removes the profile's other contents. Use a disposable test profile that holds nothing worth keeping.

Choose one mode. Each invocation runs the suite and consumes provider quota.

```bash
./test/run-e2e-all.sh                          # parallel (default)
# E2E_RUN_MODE=sequential ./test/run-e2e-all.sh  # one at a time, E2E_GAP_SECONDS apart
```

| Variable | Default | Effect |
|---|---|---|
| `E2E_RUN_MODE` | `parallel` | `sequential` runs the scripts one at a time and streams their output |
| `E2E_GAP_SECONDS` | `20` | Gap between scripts in sequential mode |
| `E2E_SCRIPT_TIMEOUT_SECONDS` | `1200` | Limit for each script except `10_config_recipes.sh`; exit `124` is reported as a timeout. In parallel mode the timeout also stops the script's `pi`, `claude` and `codex` processes |
| `E2E_RECIPES_SCRIPT_TIMEOUT_SECONDS` | `2400` | Limit for `10_config_recipes.sh`, with the same timeout handling as `E2E_SCRIPT_TIMEOUT_SECONDS` |
| `E2E_SKIP_BUILD` | unset | `1` uses existing builds; the runner sets it for every scenario after its own build |
| `E2E_RECIPE_TIMEOUT_SECONDS` | `600` | Limit for each attempt in `10_config_recipes.sh`, through `pi` or the direct tool driver; a recipe makes up to three attempts |
| `E2E_RETRY_GAP_SECONDS` | `5` | Pause before a scenario retries an attempt that left no completed sidecar (scenarios 01 to 11 and 15) or no completed turn (scenario 14) |

Scenario 10 has its own limit because one recipe that needs all three 600-second attempts, with the 5-second `E2E_RETRY_GAP_SECONDS` pause between attempts, runs for ≈1,810 seconds; the recipes run concurrently, so that is also the scenario's longest expected run. The 2026-11-09 evidence (`evidence/agents/2026-11-09-post-release/`) recommends 2,400 seconds. The other scripts keep 1,200 seconds so that a hung scenario fails promptly. When scenario 10 reports `TIMED OUT`, raise `E2E_RECIPES_SCRIPT_TIMEOUT_SECONDS` or lower `E2E_RECIPE_TIMEOUT_SECONDS`. The traced runner below applies the same two limits.

Use sequential mode where an account meets OpenRouter's 402 in-flight spending limit, or to watch one scenario's output as it runs. It serialises scenario scripts only. Within a script, scenario 10 still runs its five recipes concurrently, scenarios 02, 05 and 06 run their two cases or arms concurrently, and scenario 13 runs its four sessions concurrently. A scenario run by hand alongside others needs `E2E_SKIP_BUILD=1` after a single `npm run build:all`, or scenarios 11 to 14 rebuild the standalone bundle while another loads it.

### Traced Evidence Runs

[`test/run-e2e-parallel.sh`](../test/run-e2e-parallel.sh) runs scenarios 01 to 12, 15 to 18 and 20 with tracing, for investigating what limits or breaks live runs. Run `npm run build:all` first. Each scenario gets an isolated `HOME`, XDG directories, npm cache and trace directory under `.tmp/e2e-evidence/<run>/`, and the run records the key's account state (limit, usage, free-tier flag) at start and end without the key itself.

Choose one mode. Each invocation runs the suite and consumes provider quota.

```bash
npm run build:all
./test/run-e2e-parallel.sh
# E2E_RUN_MODE=sequential ./test/run-e2e-parallel.sh
node test/e2e/analyze-evidence.mjs .tmp/e2e-evidence/<run>
```

Pass the run directory printed by the chosen invocation to `test/e2e/analyze-evidence.mjs`.

A harness-only `Pi` extension (`test/e2e/trace-extension.mjs`) records each extension model call by stage, with its HTTP status, selected rate-limit headers, stop reason and latency, and each agent-loop response separately. A global fetch tracer (`test/e2e/trace-fetch.mjs`) covers the standalone MCP transport. Use the extension trace for native model calls: absence from the global fetch trace does not establish that a native call did not occur. The analyser writes `analysis.json` into the run directory. It does not export whole model conversations. It retains status counts, stop reasons, research arguments (including queries and extraction prompts) and selected progress and error text. Inspect the derived file as well as the raw traces before promoting either. It reads every `.jsonl` file under each scenario's `pi-traces/` directory, including the per-recipe subdirectories that scenario 10 writes.

On native paths `pi-ai` reports a response status only after a request succeeds, so a 429 or 402 appears as an error stop reason, not in the status counts. Read both before concluding that no rate limit occurred. Promote any run cited as evidence from `.tmp/` into `evidence/` first. Inspect the files before copying them: raw `pi-traces/` files hold conversation and tool-result content, and an interrupted scenario can leave a test profile holding an API key under its temporary directory. Exclude credential files from the copy, and record which files were retained so that a citation does not imply the whole run directory was kept.

## Claude Tool Routing

[`test/e2e/13_claude_code_plugin.sh`](../test/e2e/13_claude_code_plugin.sh) evaluates tool selection in four fresh Claude Code sessions against the generated local-tarball plugin. It distinguishes installation and skill discovery from successful skill invocation before an operation. Both search and research remain available. Prompts refer to the installed web research plugin without naming either operation; only the explicit-loading case names the skill.

| Case | Question | Skill State | Expected Operation |
|---|---|---|---|
| `descriptions-only` | Latest Model Release | Disabled with `--disable-slash-commands` | Search without skill guidance |
| `factual-auto` | Latest Model Release | Available, no explicit loading request | Skill invocation, then search |
| `factual-explicit` | Latest Package Release | Explicit loading request | Skill invocation, then search |
| `comparison-auto` | Detailed Comparison | Available, no explicit loading request | Skill invocation, then research with an extraction focus and page budget |

The factual cases allow at most two search calls and reject other plugin operations. The comparison case allows one or more research calls. The automated checks do not establish whether a follow-up query is narrower or addresses missing evidence; inspect the retained transcript to assess that distinction. The checks require successful model-visible answers, sources for search, and completed workspace artefacts for research. The sessions remove `Bash` from the tool set and pre-approve `Read`, `Glob` and `Grep` for local cache inspection. This isolates routing from `Bash` permissions and blocks direct `Bash`-based web substitution, but does not represent a host with an unrestricted shell. Other host tools remain exposed; the verifier does not exclude every indirect command or delegation route. Direct built-in web calls and all permission denials remain failures. Each result records the actual model, operation count, skill discovery and invocation, use of `ToolSearch`, and session duration. These are behavioural observations, not guarantees across models or host versions. The explicit-loading case does not measure automatic skill selection.

Run with `CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token` and an OpenRouter key, using the credential setup documented in the repository agent guide. The script parses the gitignored `.env`; it never copies the operator's login credentials. On Linux it requires [_bubblewrap_](https://github.com/containers/bubblewrap) (`bwrap`) with working user namespaces. Each Claude invocation has access to the prepared scratch tree, system files and the selected executables, not the operator's home. A probe checks that boundary before the first authenticated call. Select a model and retain traces with:

```bash
E2E_CLAUDE_MODEL='claude-opus-5-5[1m]' \
E2E_KEEP_ARTIFACTS=1 \
  ./test/e2e/13_claude_code_plugin.sh
```

This consumes live provider quota. The four sessions run at once in the shared isolated profile, each in its own workspace, and are verified afterwards in a fixed order. Factual sessions have an `E2E_TIMEOUT_SECONDS` deadline (default `180`); deep analysis has a separate `E2E_RESEARCH_TIMEOUT_SECONDS` deadline (default `540`) to allow follow-up research. Pass the research deadline through the caller's environment; the scripts do not load it from `.env`. Because the sessions run together, the scenario is bounded by the longest deadline (`540` seconds by default) plus build and installation, within the suite runner's `1200`-second per-script limit. Increase `E2E_SCRIPT_TIMEOUT_SECONDS` when raising the research deadline or allowing more installation time. Retained runs live under `.tmp/intelli-claude-e2e-*`; the plugin credential file is removed even on failure. The launcher uses an absolute vendored entrypoint, avoiding local workspace binary resolution through `npx`. Do not treat an interactive session opened in this development repository as evidence of the published package without checking its running entrypoint.

The server sends routing and skill-loading guidance in its MCP `instructions` field as well as its tool descriptions. Claude Code [documents server instructions as context used for tool discovery](https://code.claude.com/docs/en/mcp#scale-with-mcp-tool-search). With tool search enabled, names and server instructions load at session start; full definitions, including descriptions, load on demand. The `descriptions-only` case disables skills, not tool search, and does not isolate the influence of descriptions from server instructions. These instructions guide the model; they do not enforce skill loading. Deterministic protocol tests check that the server transmits them, while the live scenario checks the model's actions. The routing change leaves native `Pi` tool descriptions unchanged. The subsequent shared provenance correction changes the collation prompt, report prose and `searchSummary` description; callable parameters remain unchanged. A routing review recorded reviewer dispositions, the failed permission check, the corrected live run and a deferred source-provenance finding.

## Codex Credential Recovery

[`test/e2e/14_codex_plugin.sh`](../test/e2e/14_codex_plugin.sh) installs the generated local-tarball Codex plugin into a dedicated profile. The scenario resets that profile first, as [Live E2E Runs](#live-e2e-runs) describes. Its first real session has no configuration, workspace or credential exports and must reach the search tool's missing-credential guidance. The script then runs the vendored `setup` command with the OpenRouter key on standard input, unsets those variables and completes research through a second real session launched with `codex exec --cd` from a different directory and a non-default `XDG_CONFIG_HOME`. It also checks that the cache lands in the selected working root and that the recorded modification time of the operator's Codex login file is unchanged.

## Development

Run these commands from the repository root:

```bash
npm install
npm run build        # TypeScript -> dist/
npm test             # Native unit tests
npm run test:all     # Both packages; aggregate shown in the badge
npm run build:all    # Native build, standalone type check and bundles
npm run test:mcp:install # Independent standalone install/fetch gate
npm run test:smoke   # Smoke test

# Test in pi
pi -e ./dist/index.js

# Install as package
pi install /path/to/pi-intelli-search
```

For plugin generation, including the local tarball workflow, see [`generate-plugin-bundles.mjs`](#generate-plugin-bundlesmjs).

**Package READMEs:** the root `README.md` supplies the shared feature overview, package quick starts and footer. Edit the linked operator, usage and results guides directly under `docs/`. After changing the root README, run `npm run generate:toc`, `npm run generate:readmes` and `npm run generate:plugins`, in that order. `npm run generate:readmes` derives `packages/mcp/README.md` plus the root previews [`pi.README.md`](../pi.README.md), [`mcp.README.md`](../mcp.README.md) and [`dsh.README.md`](../dsh.README.md), and `npm run check:readmes` checks for drift and validates repository paths against candidate files; it does not establish that a release tag exists. The native package ships the same derivation, written over the root README by its `prepublishOnly` hook. Untagged content goes to the native and MCP packages; dsh is opt-in and receives only blocks that name it. Wrap package-specific sections in `<!-- packages:pi -->`, `<!-- packages:mcp -->` or `<!-- packages:mcp,dsh -->` and `<!-- /packages -->`, repository-only sections in `<!-- packages:none -->`, and package-only framing in hidden blocks such as `<!-- packages:dsh hidden`. DeepSeek Harness metadata tokens are confined to those hidden blocks. `scripts/generate-plugin-bundles.mjs` uses the same derivation entry point as the sole writer of `plugins/dsh/README.md`, making the preview and registry bundle byte-identical. The native and MCP package READMEs pin their operator, usage, results, tuning and architecture guides to their respective package tags. Compatibility records, benchmarks and other project navigation follow `main`. Every dsh link is absolute, with operational documents pinned to the matching MCP tag and other repository targets following `main`; `node scripts/check-dsh-readme-links.mjs` validates candidate and tagged output. Each derived README regenerates its contents list and validates links against its own selected view. See [`scripts/generate-package-readmes.mjs`](generate-package-readmes.mjs).

## Use of Large Language Models

Large Language Models were used extensively during the development of this project:

- **`Pi` agent** (primary development environment).
- **_GLM_ 5.1/5.2/5.3:** Primary model family for code generation and architecture, across successive releases.
- **_Kimi_ K3:** Code generation, review, and vision-dependent verification.
- **_MiniMax_ M3:** Adversarial review and analysis.
- **_Qwen_ 3.8 Max:** Review and deep research.
- **_DeepSeek_ V4 Pro:** Research and data analysis.
- **_Qwen_ 3.6 Plus:** Secondary model for review and documentation.
- **_Claude_ Opus 5.0/5.5:** Primary model for MCP variant.
