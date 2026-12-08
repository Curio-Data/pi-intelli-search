# Live-Suite Host Drift Mitigations

## Status

**Proposed on 2026-12-08 and not scheduled.** The three mitigations below are not implemented. Start work only after the owner authorises it. The scenario 12 test-harness fix is already in the tagged 0.27.0 release and did not change package runtime. The two completed cleanup actions are recorded separately under [Closed on 2026-12-08](#closed-on-2026-12-08).

## Release Observations

The live suite uses host command-line tools selected by the run, including a separately configured DeepSeek Harness and a pinned `Pi` floor host in scenario 15: [_Claude Code_](https://code.claude.com), the [_Codex_](https://github.com/openai/codex) CLI, `Pi` and the [_DeepSeek Harness_](https://github.com/deepseek-ai/deepseek-harness). The first recorded full suite for 0.27.0 ran on 7 December 2026 and passed 17 of 19 scenarios. It exposed a host trust change in scenario 12 and a separate diagnostic gap in scenario 13. Scenarios 12 and 13 passed in separate checks on 8 December, not in a second full-suite pass.

- _Claude Code_ on the maintainer host had moved from 2.1.334 to 2.1.337 on 2026-12-04. Scenario 12 then failed 2 of its 26 checks: `claude mcp list` reported "Not checked (folder not trusted; run `claude` here)" and did not start the plugin server. The last passing run on 2026-12-02 used 2.1.334. The scenario now records folder trust for its scratch workspace and passes on 2.1.337.
- Scenario 13 failed one of four sessions, and the suite's own output did not show why. The scenario keeps its scratch when it fails, but under `.tmp/intelli-claude-e2e-*`, outside the suite's run directory. The retained transcript later showed the cause: the model supplied a hostname with a path as `domains`, and the server refused the call. The corrected call succeeded, but the verifier still failed the case because it requires every plugin operation to succeed. The cause was visible in the retained transcript, not in the runner's failure tail. The original failure scratch was removed. The maintainer checkout retains the diagnosis at `evidence/agents/2026-12-07-release027/live/13-failure-diagnosis.txt`.

Both are recorded in [0.27.0 Publication](../COMPATIBILITY.md#0270-publication-2026-12-08). The maintainer receipts are under `evidence/agents/2026-12-07-release027/` and are not included in a fresh clone.

## Proposed Changes

### 1. Credential-Free Probes Before Paid Scenarios

- **Proposed behaviour.** `test/run-e2e-all.sh` would run scenarios 12, 18 and 20 first, as a probe stage. It would start the other scenarios only when all three pass, and the summary would name the probe that stopped the suite.
- **Why these three.** They make no provider calls. They check plugin installation, server startup or registration, and standalone credential setup. In the 7 December parallel run, scenario 12 failed after 22 seconds of its own runtime while provider-calling scenarios were already under way.
- **Acceptance.** In both runner modes, a failed, skipped or timed-out required probe names the scenario, returns a nonzero suite verdict, and starts no provider-calling scenario. When the probes pass, the remaining scenarios keep their current verdict rules. Decide whether the probe stage needs a deadline and whether ≈1 minute is the target for the entire stage. If a deadline is adopted, define when its clock starts after the build and verify that expiry blocks all provider-calling scenarios.
- **What it needs.** A decision on whether the probe stage must start before real-key discovery and without inherited real credentials; verification of the gating paths with stubbed or credential-free failures; `shellcheck`; the owner's approval before any full live-suite verification; review before merging.

### 2. Host Versions With Each Run

- **Proposed behaviour.** The runner would record the executable and version that each host check uses, including the default `Pi` and the separate floor binary, the DeepSeek Harness executable selected by `DSH_BIN` or `PATH`, and that probe's `pnpm`, plus Claude Code, Codex, Node.js and npm.
- **Why.** Several scenario logs already report versions, for example "Step 4: Claude Code (claude 2.1.337)", but nothing compares them, so a failure caused by an update is diagnosed from the logs of earlier runs. The 0.27.0 release record collated them by hand in `hosts.txt`.
- **Acceptance.** Define which earlier run supplies the baseline, including when a last passing run is comparable. The summary names the selected run and shows the old and new values, or states that no comparable baseline is available. Missing executables and unavailable versions are reported explicitly, not as unchanged. Version reporting stays informational: the scenario verdicts still decide the suite. The location of `hosts.json` is defined for both runner modes.
- **What it needs.** `shellcheck`; the same approved suite run as change 1; review.

### 3. Failed-Scenario Traces That Can Be Found

- **Proposed behaviour.** On failure, a scenario would retain diagnostic files that pass its credential checks. In either runner mode, the failure summary would identify those files or explain why diagnostics were withheld, without printing an unverified path. Scenario 13's opt-in success retention would stay.
- **Why.** Scenarios 01 to 09, 11 and 15 remove their isolated profile and workspace when their exit traps run. Scenario 10 removes each recipe's directories when execution reaches that recipe's cleanup. The parallel runner keeps per-scenario logs in its run directory; several scripts also write their own `.e2e-logs/` files. Scenarios 12, 13, 14, 18 and 20 retain scratch on ordinary failure, and 16 and 17 leave it on success and failure. Scenario 13 also retains successful scratch with `E2E_KEEP_ARTIFACTS=1`. The runner does not list retained scratch paths separately, so the full scenario log must be checked, not just its tail.
- **Credential caution.** Retention must not turn a failed run into a secret store. Do not publish a retained path or copy evidence if credential removal or redaction cannot be verified. Treat `auth.json` as sensitive: it can contain both the OpenRouter key and a separate loop-provider key. Scenario 13 removes its scratch plugin credential before keeping its scratch. Account separately for the real `openrouter.key` that scenario 14's setup writes under its scratch `XDG_CONFIG_HOME`, which that scenario's failure retention keeps today. Never copy or delete the separate Codex test login as part of this change. Check logs, events and configuration contents as well as file names. If an interruption leaves unverified scratch, keep it private and do not cite or promote it. Log tails and scratch paths are not durable citations.
- **Acceptance.** In both runner modes, the failure summary points to a verified safe diagnostic when one is retained, or states why no diagnostic can be shared. Use a deliberate failure with dummy credentials to show that the retained diagnostic identifies the cause without a repeat run. Require the dummy secret to be absent from the retained files and from the runner's failure output, including its summary. Verify that the withheld-diagnostic case reports why diagnostics were withheld without printing the unverified path or its contents.
- **What it needs.** The same approved suite run and review, plus that deliberate-failure demonstration.

## Related Findings From the Same Release

These carry the same status: recorded, not scheduled.

- **`domains` format.** The three shared `domains` descriptions in `src/core/schemas.ts` omit the input format. One of four Claude Code sessions on 2026-12-07 supplied `github.com/microsoft/TypeScript`; the server refused it with "domains must contain hostnames, not URLs", and the model corrected the call. If the owner approves a change, state that the values are hostnames such as `example.com`, without a scheme or path. Follow the shared-core version rule, including the matching dsh pin, and update the native contract fixtures that capture these descriptions.
- **Recovery after an unknown staging outcome.** An inconclusive `Stage publish` step is not proof that staging did not occur. Stop and have the owner check the npm staging state. The host can dispatch with `--retry` after that check, but the workflow still stops before staging while the earlier result remains inconclusive. The existing fixtures cover both behaviours. No override or later recovery procedure is authorised here.
- **Consumer audit.** On 8 December 2026 the audit of a fresh 0.27.0 native install reported two low-severity entries: one `minimatch` advisory ([GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w)) and one for the host peer that brings it in. The release checkout audit reported zero. Recheck the consumer when a host bump is authorised.

## Closed on 2026-12-08

These findings were recorded and closed on the same day, with the owner's approval. They stay here as the record of what was removed.

- **Scratch `auth.json` files.** The maintainer counted 76 files named `auth.json` in repository scratch and reported that none matched the operator's then-current OpenRouter key. The comparison printed no credential values and did not rule out other credentials or check files with other names. The maintainer recorded deleting all 76 files and the other scratch covered by the owner's approval. Keep retained profiles and traces private. Further cleanup requires the owner's approval.
- **Branches and worktrees.** The maintainer recorded removing six merged `dsh-readme-*` worktrees and deleting 22 merged branch refs: 15 local and seven on `origin`. The remote deletions included `release/0.25.0`, `release/0.25.1`, `release/0.25.2` and `release/0.26.0`. The earlier deletion of `release/0.27.0`, after its merge on the same day, is not included in that count. The unmerged study branch `study/codemode-research-handoff` remains locally and on `origin`. `feat/codemode-research` remains on `origin` only. Retained reports that name the removed worktree paths are historical records of where the work happened.

The inventory, the checks made before each removal and the state afterwards are in the maintainer's retirement record, `evidence/agents/2026-12-07-release027/retirement/RECORD.md`, which is not in a fresh clone.

## Fresh-Agent Prompt

Read this plan, [Development and Release Checks](../../AGENTS.md#development-and-release-checks) and [Release Staging](../../AGENTS.md#release-staging). For a planning-only handover, recommend one change to take up first, cite its entry point and describe its prerequisites and risks. Wait for the owner's approval before implementing or running verification. This plan authorises no provider calls, tags, dispatch, staging, publishing or cleanup.
