// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd

// scripts/lib/release-dispatch.mjs
//
// Decision logic for starting the GitHub-hosted staging workflow for one
// approved package tag from the maintainer's host. Every external command is
// injected by the caller, so tests exercise the whole contract with fixtures
// and nothing here reaches GitHub, Git or npm by itself.
//
// What this module never does: publish, stage, approve, create or edit a
// GitHub Release, push, or write a tag. Its one outward action is
// `gh workflow run release.yml --ref <tag>`, and only after every check in
// assess() passes. The hosted workflow repeats the checks that matter and
// remains the authority on what is staged; the owner still approves each
// staged package on npm.
//
// Three rules shape the design:
//   - Reconcile before requesting. The state of earlier dispatches for this
//     tag and commit is established first, from any checkout, so a maintainer
//     recovering from an incident gets the run's state before anything else.
//   - Only a Stage publish step that never ran proves nothing was staged. A
//     step that failed, was cancelled or timed out leaves the package's state
//     unknown, on the host and on the runner.
//   - One request at most, recorded before it is sent. A request whose run
//     is not identified is reported as unconfirmed and never repeated here.

export const WORKFLOW = "release.yml";
export const CI_WORKFLOW = "ci.yml";
export const EVENT = "workflow_dispatch";
export const DEFAULT_BRANCH = "main";
export const STAGE_STEP = "Stage publish";
export const RECEIPT_SCHEMA = 1;
/** One page of dispatch runs. A full page is incomplete evidence, never proof that nothing earlier exists. */
export const RUN_LIMIT = 100;
const CI_LIMIT = 20;
/** The fields that identify a dispatch run; displayTitle carries the workflow's run-name. */
const LIST_FIELDS = "databaseId,headBranch,headSha,displayTitle,event,status,conclusion,url,createdAt";
const VIEW_FIELDS = "databaseId,headBranch,headSha,displayTitle,event,status,conclusion,attempt,workflowDatabaseId,url";

/** Exit codes. Every code above 1 sends nothing. */
export const EXIT = Object.freeze({
  confirmed: 0,
  rejected: 1,
  unconfirmed: 2,
  alreadyDispatched: 3,
  unresolvedRequest: 4,
});

/** The verdict word printed for each exit code. */
export const VERDICT = Object.freeze({
  [EXIT.confirmed]: "CONFIRMED",
  [EXIT.rejected]: "REFUSED",
  [EXIT.unconfirmed]: "UNCONFIRMED",
  [EXIT.alreadyDispatched]: "ALREADY DISPATCHED",
  [EXIT.unresolvedRequest]: "UNRESOLVED",
});

const TAG_PATTERN = /^(pi|mcp|dsh)-v(\d+\.\d+\.\d+(?:-[\w.-]+)?)$/;
const COMMIT_PATTERN = /^[0-9a-f]{40}$/;
const RUN_URL_PATTERN = /https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/actions\/runs\/(\d+)/;
const REQUEST_OUTCOMES = ["sending", "confirmed", "unconfirmed", "failed", "refused"];

export const PACKAGES = Object.freeze({
  pi: {
    name: "@curio-data/pi-intelli-search",
    directory: ".",
    manifest: "package.json",
  },
  mcp: {
    name: "@curio-data/mcp-intelli-search",
    directory: "packages/mcp",
    manifest: "packages/mcp/package.json",
  },
  dsh: {
    name: "@curio-data/dsh-intelli-search",
    directory: "plugins/dsh",
    manifest: "plugins/dsh/package.json",
  },
});

/** A refused request. `code` is one of EXIT; `facts` holds what was verified before the refusal. */
export class Rejection extends Error {
  constructor(code, message, facts = {}) {
    super(message);
    this.name = "Rejection";
    this.code = code;
    this.facts = facts;
  }
}

/** Parse a package release tag. Throws Rejection for branches, historical unprefixed tags and anything else. */
export function selectPackage(tag) {
  const [, pkg, version] = TAG_PATTERN.exec(tag ?? "") ?? [];
  if (!pkg) {
    throw new Rejection(
      EXIT.rejected,
      `'${tag}' is not a package release tag. Use pi-vX.Y.Z, mcp-vX.Y.Z or dsh-vX.Y.Z. Branch names, ` +
        "commit SHAs and the historical unprefixed vX.Y.Z native tags (0.14.0 and older) are not staged.",
    );
  }
  return { pkg, version, ...PACKAGES[pkg] };
}

export function normaliseCommit(commit) {
  const value = (commit ?? "").trim().toLowerCase();
  if (!COMMIT_PATTERN.test(value)) {
    throw new Rejection(
      EXIT.rejected,
      `Approved commit '${commit}' is not a full 40-character commit SHA. Copy the full SHA from the approval; abbreviated SHAs are ambiguous.`,
    );
  }
  return value;
}

/** Read `git ls-remote --tags` output for one tag. An annotated tag reports its peeled commit on a `^{}` line. */
export function remoteTagCommit(lsRemote, tag) {
  const lines = String(lsRemote).split("\n").filter((line) => line.trim());
  const peeled = lines.find((line) => line.endsWith(`refs/tags/${tag}^{}`));
  const direct = lines.find((line) => line.endsWith(`refs/tags/${tag}`));
  const sha = (peeled ?? direct)?.split(/\s+/)[0] ?? "";
  if (!COMMIT_PATTERN.test(sha)) {
    throw new Rejection(
      EXIT.rejected,
      `Tag ${tag} does not exist on origin. Staging starts only from a tag that exists remotely; create it as part of the approved release.`,
    );
  }
  return sha;
}

/** The owner and name of a GitHub repository URL (SSH or HTTPS), or null for any other remote. */
export function githubRepository(url) {
  const text = String(url ?? "").trim().replace(/\/?\.git$/, "");
  const match =
    /^(?:git@|ssh:\/\/git@)github\.com[:/]([^/\s]+)\/([^/\s]+)$/.exec(text) ??
    /^https?:\/\/github\.com\/([^/\s]+)\/([^/\s]+)$/.exec(text);
  return match ? { owner: match[1], repo: match[2] } : null;
}

/**
 * Mirror of release.yml's exact-commit CI selection: among push runs of
 * ci.yml for the commit, the newest run on main or a release/** branch must
 * have completed successfully. A red run on another branch is not consulted.
 */
export function selectCiBranch(runs) {
  const eligible = runs.filter(
    (run) => run.headBranch === DEFAULT_BRANCH || String(run.headBranch).startsWith("release/"),
  );
  const newest = eligible[0];
  return newest && newest.status === "completed" && newest.conclusion === "success" ? newest : null;
}

/** The workflow's `on:` mapping, read without a YAML library: from a top-level `on:` to the next top-level key. */
export function triggerBlock(workflowText) {
  const lines = String(workflowText).split("\n");
  const start = lines.findIndex((line) => /^on:/.test(line));
  if (start < 0) return "";
  const block = [lines[start]];
  for (const line of lines.slice(start + 1)) {
    if (line.trim() === "" || line.startsWith(" ") || line.startsWith("#")) block.push(line);
    else break;
  }
  return block.join("\n");
}

/** Whether the workflow file starts on workflow_dispatch. A job of that name does not count. */
export function hasDispatchTrigger(workflowText) {
  const block = triggerBlock(workflowText);
  return /^on:.*\bworkflow_dispatch\b/.test(block) || /^ {2,}workflow_dispatch:/m.test(block);
}

/** The title the workflow's run-name gives each dispatch run, so a run is recognised without assuming how GitHub reports a tag ref. */
export function runName(tag, commit) {
  return `stage ${tag} @ ${commit}`;
}

/**
 * The dispatch runs for one package tag at one commit. Native, MCP and dsh
 * tags can share a commit, so the commit alone is not an identity; a run
 * matches by its tag or by its run-name title.
 */
export function matchingRuns(runs, tag, commit) {
  const title = runName(tag, commit);
  return runs.filter(
    (run) =>
      run.headSha === commit &&
      (run.event === undefined || run.event === EVENT) &&
      (run.headBranch === tag || run.displayTitle === title),
  );
}

function isThisRun(run, tag, commit, workflowId) {
  return (
    run.event === EVENT &&
    run.headSha === commit &&
    (run.headBranch === tag || run.displayTitle === runName(tag, commit)) &&
    (workflowId === undefined || String(run.workflowDatabaseId) === String(workflowId))
  );
}

/**
 * What the Stage publish steps of a run prove, across its attempts.
 *   staged: one succeeded. not-staged: none ran (skipped or absent).
 *   unknown: one ended any other way; the registry may hold the package.
 */
export function stageState(conclusions) {
  if (conclusions.includes("success")) return "staged";
  if (conclusions.every((conclusion) => conclusion === "skipped" || conclusion == null)) return "not-staged";
  return "unknown";
}

/** Stage publish conclusions of every attempt of a run. The default `gh run view` shows only the latest attempt. */
async function stageConclusions(runId, deps, repoArgs) {
  const latest = await deps.ghJson(["run", "view", String(runId), ...repoArgs, "--json", "attempt,jobs"]);
  const attempts = Math.max(1, Number(latest.attempt) || 1);
  const perAttempt = [latest.jobs ?? []];
  for (let attempt = attempts - 1; attempt >= 1; attempt--) {
    const earlier = await deps.ghJson(["run", "view", String(runId), "--attempt", String(attempt), ...repoArgs, "--json", "jobs"]);
    perAttempt.push(earlier.jobs ?? []);
  }
  return perAttempt.flatMap((jobs) =>
    jobs.flatMap((job) => (job.steps ?? []).filter((step) => step.name === STAGE_STEP).map((step) => step.conclusion ?? null)),
  );
}

/**
 * Classify the dispatch runs listed for this tag and commit.
 *   active: at least one has not completed.
 *   staged: one succeeded, or a Stage publish step succeeded in any attempt.
 *   unknown: one ended with a Stage publish step that was not skipped (failed, cancelled, timed out).
 *   failed-before-staging: every run ended before its Stage publish step ran.
 *   none: no run is listed.
 */
export async function classifyRuns(runs, deps, repoArgs = []) {
  const active = runs.filter((run) => run.status !== "completed");
  if (active.length > 0) return { state: "active", runs: active };
  const staged = [];
  const unknown = [];
  const notStaged = [];
  for (const run of runs) {
    if (run.conclusion === "success") {
      staged.push(run);
      continue;
    }
    const state = stageState(await stageConclusions(run.databaseId, deps, repoArgs));
    if (state === "staged") staged.push(run);
    else if (state === "unknown") unknown.push(run);
    else notStaged.push(run);
  }
  if (staged.length > 0) return { state: "staged", runs: staged };
  if (unknown.length > 0) return { state: "unknown", runs: unknown };
  if (notStaged.length > 0) return { state: "failed-before-staging", runs: notStaged };
  return { state: "none", runs: [] };
}

function describeRuns(runs) {
  return runs
    .map((run) => `${run.url ?? `run ${run.databaseId}`} (${run.status ?? "?"}, ${run.conclusion ?? "no conclusion"})`)
    .join(", ");
}

/** A receipt entry is usable only if every recorded request carries a timestamp and a known outcome. Anything else is unreadable, and counts as an unresolved request. */
export function normaliseReceipt(receipt, tag, commit) {
  const valid =
    receipt &&
    receipt.tag === tag &&
    receipt.commit === commit &&
    Array.isArray(receipt.requests) &&
    receipt.requests.length > 0 &&
    receipt.requests.every((request) => request && typeof request.requestedAt === "string" && REQUEST_OUTCOMES.includes(request.outcome));
  return valid ? receipt : { schemaVersion: RECEIPT_SCHEMA, tag, commit, path: receipt?.path, unreadable: true, requests: [{ requestedAt: "unknown", outcome: "unreadable receipt" }] };
}

const isUnresolved = (request) => !request || request.outcome !== "confirmed" && request.outcome !== "refused";

/** A fresh record that appends to the earlier receipt's history. The earlier receipt is not mutated. */
export function appendReceipt(earlier, { tag, commit, requestedAt }) {
  const record = earlier && !earlier.unreadable && Array.isArray(earlier.requests) ? structuredClone(earlier) : { schemaVersion: RECEIPT_SCHEMA, tag, commit, requests: [] };
  delete record.path;
  delete record.unreadable;
  record.requests.push({ requestedAt, outcome: "sending" });
  return record;
}

function settleReceipt(record, outcome, extra = {}) {
  const last = record.requests.at(-1);
  if (last && last.outcome === "sending") Object.assign(last, { outcome, ...extra });
  return record;
}

function runIdFrom(text) {
  return RUN_URL_PATTERN.exec(text ?? "")?.[1] ?? null;
}

/** Run one verification command, or refuse with its output. Refusal here always precedes any request. */
async function required(command, summary, facts) {
  try {
    return await command();
  } catch (error) {
    throw new Rejection(EXIT.rejected, `${summary}: ${error.message}`, facts);
  }
}

/** After a request has been sent, a failing lookup means "not identified yet", never an error: the request cannot be taken back. */
async function quietly(query) {
  try {
    return await query();
  } catch {
    return null;
  }
}

async function manifestAt(git, commit, path) {
  try {
    return JSON.parse(await git(["show", `${commit}:${path}`]));
  } catch (error) {
    throw new Rejection(EXIT.rejected, `Could not read ${path} at ${commit}: ${error.message}`);
  }
}

/**
 * Run every check that must pass before a dispatch request is sent, in three
 * parts. Identity first: the tag on origin names the approved commit. Then
 * reconciliation: earlier dispatches and this host's requests for that tag
 * and commit are reported, from any checkout, before anything needed only to
 * make a new request. Last come the dispatch-only checks: checkout,
 * manifests, trigger, workflow registration, exact-commit CI and release
 * order. Returns the verified facts, or throws Rejection.
 */
export async function assess({ tag, approvedCommit, retry = false }, deps) {
  const selection = selectPackage(tag);
  const commit = normaliseCommit(approvedCommit);
  const facts = { tag, commit, ...selection };
  const git = (args) => deps.git(args);

  // Identity.
  const tagCommit = remoteTagCommit(await deps.git(["ls-remote", "--tags", "origin", `refs/tags/${tag}`, `refs/tags/${tag}^{}`]), tag);
  if (tagCommit !== commit) {
    throw new Rejection(
      EXIT.rejected,
      `Tag ${tag} points at ${tagCommit} on origin, not at the approved commit ${commit}. The tag and the approval must name one commit.`,
      facts,
    );
  }
  // One repository for every GitHub query and the request, taken from the
  // configured origin URL alone (not its insteadOf transport rewrite), so an
  // ambient GH_REPO or a fork cannot send the request elsewhere.
  const repository = githubRepository(await required(() => git(["config", "--get", "remote.origin.url"]), "Could not read the origin URL", facts));
  if (!repository) {
    throw new Rejection(EXIT.rejected, "origin is not a GitHub repository, so there is one repository to dispatch in and it is not this one.", facts);
  }
  const slug = `${repository.owner}/${repository.repo}`;
  const repoArgs = ["--repo", slug];
  facts.repository = slug;

  // Reconciliation: earlier dispatches for this tag and commit.
  const listed = await deps.ghJson([
    "run", "list", "--workflow", WORKFLOW, "--event", EVENT, "--commit", commit,
    "--limit", String(RUN_LIMIT), ...repoArgs, "--json", LIST_FIELDS,
  ]);
  if (listed.length >= RUN_LIMIT) {
    throw new Rejection(
      EXIT.rejected,
      `The newest ${RUN_LIMIT} dispatch runs at ${commit} fill the page, so an earlier staging of ${tag} cannot be ruled out. Nothing is sent; inspect the Actions page for ${slug}.`,
      facts,
    );
  }
  const receipt = await deps.readReceipt(tag, commit);
  facts.receipt = receipt ? normaliseReceipt(receipt, tag, commit) : null;
  const lastRequest = facts.receipt?.requests.at(-1);
  const runs = matchingRuns(listed, tag, commit);
  // A run the receipt names is checked directly: a listing can lag or truncate.
  if (lastRequest?.outcome === "confirmed" && lastRequest.runId) {
    const named = await quietly(() => deps.ghJson(["run", "view", String(lastRequest.runId), ...repoArgs, "--json", VIEW_FIELDS]));
    if (named && isThisRun(named, tag, commit) && !runs.some((run) => String(run.databaseId) === String(named.databaseId))) runs.push(named);
  }
  const prior = await classifyRuns(runs, deps, repoArgs);
  facts.prior = prior;
  const earlier = describeRuns(prior.runs);
  const npmCheck = `Check ${selection.name}@${selection.version} on npmjs.com before doing anything else; this command sends nothing.`;
  if (prior.state === "active") {
    throw new Rejection(EXIT.alreadyDispatched, `A staging run for ${tag} at ${commit} is already in progress: ${earlier}. Wait for it.`, facts);
  }
  if (prior.state === "staged") {
    facts.published = await quietly(() => deps.npmView(`${selection.name}@${selection.version}`));
    throw new Rejection(
      EXIT.alreadyDispatched,
      facts.published === selection.version
        ? `${tag} at ${commit} is already public on npm as ${selection.name}@${selection.version}; it was staged by ${earlier}. Nothing is left to stage.`
        : `${tag} at ${commit} was staged by ${earlier}. That is an earlier event: the version is now awaiting approval, already public or rejected on npmjs.com. ${npmCheck}`,
      facts,
    );
  }
  // --retry is the maintainer's statement that the registry was checked.
  if (prior.state === "unknown" && !retry) {
    throw new Rejection(
      EXIT.alreadyDispatched,
      `A dispatch for ${tag} at ${commit} ended a Stage publish attempt without succeeding or being skipped: ${earlier}. The package may already be staged. ${npmCheck} Re-run with --retry only after that check.`,
      facts,
    );
  }
  if (facts.receipt?.unreadable) {
    throw new Rejection(
      EXIT.unresolvedRequest,
      `The receipt for ${tag} at ${commit} (${facts.receipt.path}) cannot be read, so an earlier request cannot be ruled out. Move it aside, keeping it as evidence, and re-run. --retry does not override this.`,
      facts,
    );
  }
  if (facts.receipt && !retry && isUnresolved(lastRequest)) {
    throw new Rejection(
      EXIT.unresolvedRequest,
      `A dispatch for ${tag} at ${commit} was requested from this host at ${lastRequest.requestedAt} and is unresolved (recorded outcome: ${lastRequest.outcome}${lastRequest.error ? `: ${lastRequest.error}` : ""}); no run for it is listed. ` +
        "The listing can lag, so this absence is not permission to dispatch again. Check " +
        `gh run list --workflow ${WORKFLOW} --event ${EVENT} --commit ${commit} --repo ${slug} or the Actions page; once the run appears this command reports it. Use --retry only after confirming that no run was created.`,
      facts,
    );
  }
  if (prior.state === "failed-before-staging" && !retry) {
    throw new Rejection(
      EXIT.alreadyDispatched,
      `An earlier dispatch for ${tag} at ${commit} failed before its Stage publish step ran: ${earlier}. Correct the cause, then re-run with --retry.`,
      facts,
    );
  }

  // Dispatch-only checks.
  const head = (await git(["rev-parse", "HEAD"])).trim();
  facts.head = head;
  if (head !== commit) {
    throw new Rejection(
      EXIT.rejected,
      `The checked-out commit is ${head}, not the approved commit ${commit}, so the checkout, the tag and the approval do not name one commit. Run this from a checkout at ${commit}.`,
      facts,
    );
  }
  const manifest = await manifestAt(git, commit, selection.manifest);
  facts.manifestPackage = manifest; // name and version read from the commit
  if (manifest.version !== selection.version) {
    throw new Rejection(
      EXIT.rejected,
      `Tag ${tag} names version ${selection.version}, but ${selection.manifest} at ${commit} is ${manifest.version}.`,
      facts,
    );
  }
  if (manifest.name !== selection.name) {
    throw new Rejection(
      EXIT.rejected,
      `${selection.manifest} at ${commit} names '${manifest.name}', not '${selection.name}', the package this tag selects.`,
      facts,
    );
  }

  if (!hasDispatchTrigger(await git(["show", `${commit}:.github/workflows/${WORKFLOW}`]))) {
    throw new Rejection(
      EXIT.rejected,
      `release.yml at tag ${tag} does not start on workflow_dispatch, so this tag cannot be dispatched. ` +
        "Dispatch uses the workflow file at the selected ref, and a tag cut before the trigger existed does not gain it.",
      facts,
    );
  }
  await required(() => git(["fetch", "--quiet", "--no-tags", "origin", DEFAULT_BRANCH]), `Could not fetch ${DEFAULT_BRANCH} from origin`, facts);
  if (!hasDispatchTrigger(await git(["show", `FETCH_HEAD:.github/workflows/${WORKFLOW}`]))) {
    throw new Rejection(
      EXIT.rejected,
      `release.yml on the default branch ${DEFAULT_BRANCH} does not start on workflow_dispatch. Land the release-tooling change on ${DEFAULT_BRANCH} before the first dispatched tag.`,
      facts,
    );
  }
  // The registered workflow, by filename and repository. GitHub lists a
  // workflow only once its file is on the default branch; its id later
  // verifies the run gh reports.
  const workflow = await required(
    () => deps.ghJson(["api", `repos/${repository.owner}/${repository.repo}/actions/workflows/${WORKFLOW}`]),
    `GitHub does not list ${WORKFLOW} for ${slug}`,
    facts,
  );
  if (workflow.state !== "active") {
    throw new Rejection(EXIT.rejected, `${WORKFLOW} on ${slug} is ${workflow.state}, not active. Re-enable it before dispatching.`, facts);
  }
  facts.workflowId = workflow.id;

  // Exact-commit CI on an eligible branch, selected exactly as release.yml selects it.
  const ciRuns = await deps.ghJson([
    "run", "list", "--workflow", CI_WORKFLOW, "--event", "push", "--commit", commit,
    "--limit", String(CI_LIMIT), ...repoArgs, "--json", "headBranch,status,conclusion,headSha,url",
  ]);
  const ci = selectCiBranch(ciRuns);
  if (!ci) {
    const seen = ciRuns.map((run) => `${run.headBranch}: ${run.status}/${run.conclusion ?? "-"}`).join(", ") || "none";
    throw new Rejection(
      EXIT.rejected,
      `No successful push run of ${CI_WORKFLOW} on ${commit} for ${DEFAULT_BRANCH} or a release/** branch (runs seen: ${seen}). Wait for exact-commit CI before staging.`,
      facts,
    );
  }
  await required(
    () => git(["fetch", "--quiet", "--no-tags", "origin", ci.headBranch]),
    `Could not fetch the CI branch ${ci.headBranch} from origin. release.yml requires it to exist; a release branch deleted after its merge cannot be staged`,
    facts,
  );
  // The fetched tip, not a remote-tracking ref, which a restricted refspec may not update.
  const tip = (await git(["rev-parse", "FETCH_HEAD"])).trim();
  await required(
    () => git(["merge-base", "--is-ancestor", commit, tip]),
    `${commit} is not on the fetched tip of ${ci.headBranch}`,
    facts,
  );
  facts.ci = ci;

  const mcpVersion = selection.pkg === "pi" || selection.pkg === "dsh" ? (await manifestAt(git, commit, PACKAGES.mcp.manifest)).version : undefined;
  facts.mcpVersion = mcpVersion;
  if (selection.pkg === "pi") {
    const core = (version) => version.split("-")[0].split(".").slice(0, 2).join(".");
    if (core(mcpVersion) !== core(selection.version)) {
      throw new Rejection(
        EXIT.rejected,
        `Native ${selection.version} and MCP ${mcpVersion} at ${commit} do not share a minor version. Fix the manifests on a new commit and tag that.`,
        facts,
      );
    }
  }
  if (selection.pkg === "dsh") {
    if (mcpVersion !== selection.version) {
      throw new Rejection(
        EXIT.rejected,
        `The MCP manifest at ${commit} is ${mcpVersion}, not ${selection.version}. The dsh bundle launches the exact MCP version it mirrors.`,
        facts,
      );
    }
    const published = await required(() => deps.npmView(`${PACKAGES.mcp.name}@${selection.version}`), "The public registry could not be queried for the MCP pin", facts);
    facts.publishedMcp = published;
    if (published !== selection.version) {
      throw new Rejection(
        EXIT.rejected,
        `dsh ${selection.version} stages only after its exact MCP pin is public: ${PACKAGES.mcp.name}@${selection.version} is not on the public registry (npm view returned ${published ?? "nothing"}). Publish MCP first.`,
        facts,
      );
    }
  }
  return { eligible: true, ...facts };
}

/**
 * Identify the run the request created. Each round tries a run id printed
 * by gh, then the listing, until one is verified as this dispatch's run or
 * the wait ends. Without a usable id, exactly one new matching run is
 * accepted: when an earlier unlisted request surfaces at the same time, the
 * candidates cannot be told apart and the dispatch stays unconfirmed.
 */
async function identifyRun({ printed, assessment, waitMs, pollMs }, deps, repoArgs) {
  const { tag, commit, workflowId, prior } = assessment;
  const known = new Set(prior.runs.map((run) => String(run.databaseId)));
  const start = deps.clock();
  const remaining = () => waitMs - (deps.clock() - start);
  for (;;) {
    if (printed) {
      const run = await quietly(() => deps.ghJson(["run", "view", String(printed), ...repoArgs, "--json", VIEW_FIELDS]));
      if (run && isThisRun(run, tag, commit, workflowId)) return { url: run.url, runId: String(run.databaseId) };
    }
    const page = await quietly(() =>
      deps.ghJson(["run", "list", "--workflow", WORKFLOW, "--event", EVENT, "--commit", commit, "--limit", String(RUN_LIMIT), ...repoArgs, "--json", VIEW_FIELDS]),
    );
    if (page) {
      const fresh = matchingRuns(page, tag, commit).filter((run) => !known.has(String(run.databaseId)));
      const verified = fresh.filter((run) => isThisRun(run, tag, commit, workflowId));
      if (verified.length === 1) return { url: verified[0].url, runId: String(verified[0].databaseId) };
      if (verified.length > 1) {
        return {
          url: null,
          warning: `${verified.length} new runs match ${tag} at ${commit} (${verified.map((run) => run.url).join(", ")}); this request cannot be tied to one of them.`,
        };
      }
    }
    if (remaining() <= 0) return null;
    await deps.sleep(Math.max(0, Math.min(pollMs, remaining())));
  }
}

/**
 * Assess, then (unless `check`) send exactly one dispatch request and report
 * the matching run. The receipt is written before the request is sent. A
 * request whose run is not identified within `waitMs` is reported as
 * unconfirmed and never repeated here.
 */
export async function dispatchRelease(options, deps) {
  const { tag, approvedCommit, check = false, retry = false, waitMs = 120_000, pollMs = 5_000 } = options;
  const assessment = await assess({ tag, approvedCommit, retry }, deps);
  if (check) return { code: EXIT.confirmed, outcome: "eligible", assessment, warnings: [] };
  const { commit, repository } = assessment;
  const repoArgs = ["--repo", repository];

  // Before the request, a receipt that cannot be written stops here: nothing
  // has been sent. After it, the same failure is only a warning, because the
  // request cannot be taken back and its outcome must still be reported.
  const record = appendReceipt(assessment.receipt, { tag, commit, requestedAt: deps.now() });
  await deps.writeReceipt(tag, commit, record);
  const warnings = [];
  const settle = async (outcome, extra) => {
    try {
      await deps.writeReceipt(tag, commit, settleReceipt(record, outcome, extra));
    } catch (error) {
      warnings.push(`The receipt was not updated (${error.message}); keep this output as the record of the request.`);
    }
  };

  let output = "";
  let failure = null;
  try {
    output = await deps.gh(["workflow", "run", WORKFLOW, "--ref", tag, "-f", `tag=${tag}`, "-f", `commit=${commit}`, ...repoArgs]);
  } catch (error) {
    failure = error;
  }
  // GitHub's own 4xx refusal means no run was created. Any other failure
  // (a lost response, a timeout) leaves delivery unknown and is reconciled
  // with the listing like an unconfirmed dispatch.
  const refused = failure && /HTTP 4\d\d/.test(failure.message);
  if (failure && !refused) warnings.push(`gh workflow run failed, but the request may have been delivered: ${failure.message}`);
  const identified =
    failure && refused
      ? null
      : await identifyRun({ printed: runIdFrom(output), assessment, waitMs, pollMs }, deps, repoArgs);

  if (identified?.warning) warnings.push(identified.warning);
  if (identified?.url) {
    await settle("confirmed", { run: identified.url, runId: identified.runId });
    return { code: EXIT.confirmed, outcome: "confirmed", url: identified.url, assessment, warnings };
  }
  if (failure && refused) {
    await settle("refused", { error: failure.message });
    throw new Rejection(
      EXIT.rejected,
      `GitHub refused the dispatch request for ${tag} at ${commit}, so no run was created: ${failure.message}`,
      { ...assessment, warnings },
    );
  }
  await settle("unconfirmed");
  return {
    code: EXIT.unconfirmed,
    outcome: "unconfirmed",
    assessment,
    warnings,
    message:
      `Dispatch request sent for ${tag} at ${commit}, but no run was identified within ${Math.round(waitMs / 1000)} seconds${failure ? ` (gh reported: ${failure.message})` : ""}. ` +
      "Dispatch is unconfirmed: do not send it again on the basis of this absence. Check " +
      `gh run list --workflow ${WORKFLOW} --event ${EVENT} --commit ${commit} --repo ${repository} or the Actions page, ` +
      "then re-run this command without --retry to report the run once it is listed.",
  };
}
