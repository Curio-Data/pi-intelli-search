// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd

// test/release-dispatch.test.ts — deterministic contract tests for explicit
// staging dispatch. They cover the workflow text, its three dispatch steps
// (executed with a stubbed gh, including a parity check of the CI selection
// against the library), the host-side decision logic with injected commands,
// and the real CLI against a temporary Git repository with stubbed gh and npm.
// Nothing here reaches GitHub or npm, and nothing is staged.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { chmod, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  EXIT,
  PACKAGES,
  Rejection,
  RUN_LIMIT,
  VERDICT,
  classifyRuns,
  dispatchRelease,
  githubRepository,
  hasDispatchTrigger,
  matchingRuns,
  remoteTagCommit,
  runName,
  selectCiBranch,
  selectPackage,
  stageState,
  triggerBlock,
} from "../scripts/lib/release-dispatch.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const CLI = join(ROOT, "scripts", "dispatch-release.mjs");
const GH_STUB = fileURLToPath(new URL("./fixtures/release-dispatch/gh-stub.mjs", import.meta.url));
const NPM_STUB = fileURLToPath(new URL("./fixtures/release-dispatch/npm-stub.mjs", import.meta.url));
const RELEASE = readFileSync(join(ROOT, ".github/workflows/release.yml"), "utf8");
const SHA = "21ff11d5f021ca243cb7907117457d559c3b63db";
const MOVED = "8755f9b0c0d0e0f0a1b2c3d4e5f60718293a4b5c";
const WORKFLOW_ID = 266566032;
const REPO = "Curio-Data/pi-intelli-search";
const ORIGIN = `git@github.com:${REPO}.git`;
const TAG = "pi-v0.27.0";
const RUN_URL = (id: number) => `https://github.com/${REPO}/actions/runs/${id}`;

/** The trigger every tag up to 0.26.0 carries: no workflow_dispatch. */
const RELEASE_EVENT_WORKFLOW = "name: Publish to npm\non:\n  release:\n    types: [published]\njobs:\n  publish:\n    steps:\n      - run: npm stage publish\n";
const NAMES = {
  "package.json": "@curio-data/pi-intelli-search",
  "packages/mcp/package.json": "@curio-data/mcp-intelli-search",
  "plugins/dsh/package.json": "@curio-data/dsh-intelli-search",
} as const;

type Run = {
  databaseId: number;
  headBranch: string | null;
  headSha: string;
  status: string;
  conclusion: string | null;
  url: string;
  createdAt: string;
  displayTitle?: string;
  event?: string;
};
type View = Record<string, unknown> & {
  attempt?: number;
  jobs?: Array<{ steps?: Array<{ name: string; conclusion: string | null }> | null } | null>;
  attempts?: Array<{ jobs?: View["jobs"] }>;
  event?: string;
  headBranch?: string | null;
  headSha?: string;
  displayTitle?: string;
  workflowDatabaseId?: number;
  status?: string;
  conclusion?: string | null;
  url?: string;
};
type Fixture = {
  tags?: Record<string, string | [string, string]>;
  head?: string;
  originUrl?: string;
  manifests?: Record<string, string>;
  manifestNames?: Record<string, string>;
  workflowAtTag?: string;
  workflowOnMain?: string;
  workflowId?: number | null;
  workflowState?: string;
  ciRuns?: Run[];
  releaseRuns?: Run[];
  /** One run array per successive `run list --workflow release.yml` call; the last repeats. */
  releaseListing?: Run[][];
  runViews?: Record<number, View>;
  /** Package spec -> public version, for the public-registry lookups. */
  published?: Record<string, string | null>;
  npmError?: string;
  dispatchOutput?: string;
  dispatchError?: string;
  receipts?: Record<string, unknown>;
  notAncestor?: boolean;
  /** Branch name -> error text thrown by `git fetch`. */
  fetchError?: Record<string, string>;
  tip?: string;
};

const run = (id: number, over: Partial<Run> = {}): Run => ({
  databaseId: id,
  headBranch: TAG,
  headSha: SHA,
  status: "completed",
  conclusion: "success",
  url: RUN_URL(id),
  createdAt: "2026-12-03T15:00:00Z",
  event: "workflow_dispatch",
  workflowDatabaseId: WORKFLOW_ID,
  ...over,
});
const ciRun = (id: number, over: Partial<Run> = {}): Run => run(id, { headBranch: "release/0.27.0", event: "push", ...over });
const failed = (id: number, over: Partial<Run> = {}): Run => run(id, { conclusion: "failure", ...over });
const step = (conclusion: string | null) => [{ name: "Stage publish", conclusion }];
const view = (id: number, over: View = {}): View => ({
  event: "workflow_dispatch",
  headBranch: TAG,
  headSha: SHA,
  displayTitle: runName(TAG, SHA),
  workflowDatabaseId: WORKFLOW_ID,
  status: "completed",
  conclusion: "success",
  url: RUN_URL(id),
  databaseId: id,
  ...over,
});
/** `gh run view` of a failed run whose Stage publish step ended with each given conclusion, one per attempt (the default view shows only the latest). */
const stagedView = (id: number, ...conclusions: Array<string | null>): View => ({
  ...view(id),
  conclusion: "failure",
  attempt: conclusions.length,
  jobs: [{ steps: step(conclusions.at(-1) ?? null) }],
  attempts: conclusions.map((conclusion) => ({ jobs: [{ steps: step(conclusion) }] })),
});
const receiptFor = (tag = TAG, commit = SHA) => (requests: Array<Record<string, unknown>>) => ({
  [`${tag}.${commit}`]: { schemaVersion: 1, tag, commit, requests },
});

/** Injected commands backed by an in-memory repository description. */
function fake(fixture: Fixture = {}) {
  const tags = fixture.tags ?? { [TAG]: SHA };
  const manifests = fixture.manifests ?? { "package.json": "0.27.0", "packages/mcp/package.json": "0.27.0", "plugins/dsh/package.json": "0.27.0" };
  const calls = {
    git: [] as string[][],
    gh: [] as string[][],
    npm: [] as string[][],
    dispatches: 0,
    receipts: [] as Array<{ tag: string; commit: string; record: { requests: Array<Record<string, unknown>> } }>,
    sleeps: 0,
  };
  let clock = 1_000_000;
  let releaseLists = 0;
  const bound = (args: string[]) => {
    if (!args.includes("--repo") || args[args.indexOf("--repo") + 1] !== REPO) throw new Error(`not bound to one repository: gh ${args.join(" ")}`);
  };
  const deps = {
    async git(args: string[]) {
      calls.git.push(args);
      const [command, arg] = args;
      if (command === "ls-remote") {
        return `${Object.entries(tags)
          .map(([name, value]) => {
            const [object, peeled] = Array.isArray(value) ? value : [value, ""];
            return peeled ? `${object}\trefs/tags/${name}\n${peeled}\trefs/tags/${name}^{}` : `${object}\trefs/tags/${name}`;
          })
          .join("\n")}\n`;
      }
      if (command === "config") return `${fixture.originUrl ?? ORIGIN}\n`;
      if (command === "rev-parse") return `${arg === "FETCH_HEAD" ? (fixture.tip ?? SHA) : (fixture.head ?? SHA)}\n`;
      if (command === "show") {
        const path = arg.replace(/^[^:]+:/, "");
        if (path.endsWith("package.json")) {
          if (!(path in manifests)) throw new Error(`fatal: path '${path}' does not exist in '${arg}'`);
          return JSON.stringify({ name: fixture.manifestNames?.[path] ?? NAMES[path as keyof typeof NAMES], version: manifests[path] });
        }
        if (path.endsWith("release.yml")) {
          return arg.startsWith("FETCH_HEAD:") ? (fixture.workflowOnMain ?? RELEASE) : (fixture.workflowAtTag ?? RELEASE);
        }
      }
      if (command === "fetch") {
        const error = fixture.fetchError?.[args.at(-1)!];
        if (error) throw new Error(error);
        return "";
      }
      if (command === "merge-base") {
        if (fixture.notAncestor) throw new Error("merge-base: not an ancestor");
        return "";
      }
      throw new Error(`unexpected git ${args.join(" ")}`);
    },
    async gh(args: string[]) {
      calls.gh.push(args);
      bound(args);
      if (args[0] === "workflow" && args[1] === "run") {
        calls.dispatches += 1;
        if (fixture.dispatchError) throw new Error(fixture.dispatchError);
        return fixture.dispatchOutput ?? "";
      }
      throw new Error(`unexpected gh ${args.join(" ")}`);
    },
    async ghJson(args: string[]) {
      calls.gh.push(args);
      const flag = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
      if (args[0] === "api") {
        if (args[1] !== `repos/${REPO}/actions/workflows/release.yml`) throw new Error(`not bound to one repository: gh ${args.join(" ")}`);
        if (fixture.workflowId === null) throw new Error("gh api failed: HTTP 404: Not Found");
        return { id: WORKFLOW_ID, name: "Publish to npm", path: ".github/workflows/release.yml", state: fixture.workflowState ?? "active" };
      }
      bound(args);
      if (args[0] === "run" && args[1] === "list") {
        const workflow = flag("--workflow")!;
        let source: Run[];
        if (workflow === "release.yml") {
          const sequence = fixture.releaseListing;
          source = sequence ? sequence[Math.min(releaseLists, sequence.length - 1)] : (fixture.releaseRuns ?? []);
          releaseLists += 1;
        } else {
          source = fixture.ciRuns ?? [ciRun(50)];
        }
        const defaultEvent = workflow === "release.yml" ? "workflow_dispatch" : "push";
        return source
          .filter((r) => (!flag("--event") || (r.event ?? defaultEvent) === flag("--event")) && r.headSha === flag("--commit"))
          .slice(0, Number(flag("--limit")));
      }
      if (args[0] === "run" && args[1] === "view") {
        const id = Number(args[2]);
        const record = fixture.runViews?.[id];
        if (!record) throw new Error(`no view for run ${args[2]}`);
        const attempt = flag("--attempt");
        const selected = attempt === undefined ? { ...record, attempt: record.attempt ?? 1 } : { ...record, ...record.attempts?.[Number(attempt) - 1], attempt: Number(attempt) };
        if (flag("--json")!.includes("jobs") && selected.jobs === undefined) throw new Error(`run ${id} has no jobs for attempt ${attempt ?? "latest"}`);
        return selected;
      }
      throw new Error(`unexpected gh ${args.join(" ")}`);
    },
    async npmView(spec: string) {
      calls.npm.push(spec);
      if (fixture.npmError) throw new Error(fixture.npmError);
      return fixture.published?.[spec] ?? null;
    },
    async readReceipt(tag: string, commit: string) {
      const record = fixture.receipts?.[`${tag}.${commit}`];
      return record ? { ...record, path: `/receipts/${tag}.${commit}.json` } : null;
    },
    async writeReceipt(tag: string, commit: string, record: { requests: Array<Record<string, unknown>> }) {
      calls.receipts.push({ tag, commit, record: structuredClone(record) }); // each write is a snapshot
    },
    now: () => "2026-12-03T15:00:00.000Z",
    clock: () => clock,
    async sleep(ms: number) {
      calls.sleeps += 1;
      clock += ms;
    },
  };
  return { deps, calls };
}

const dispatchCall = (calls: ReturnType<typeof fake>["calls"]) => calls.gh.find((args) => args[0] === "workflow" && args[1] === "run");
async function expectRejection(promise: Promise<unknown>, code: number, pattern: RegExp, note?: string): Promise<Rejection> {
  const rejection = (await promise.then(
    () => null,
    (error: unknown) => error,
  )) as Rejection | null;
  assert.ok(rejection instanceof Rejection, note ?? `expected a Rejection matching ${pattern}`);
  assert.equal(rejection.code, code, note);
  assert.match(rejection.message, pattern, note);
  return rejection;
}

describe("release.yml: explicit dispatch replaces the release event", () => {
  it("starts on workflow_dispatch alone, with the approved tag and commit as inputs and a matchable run name", () => {
    const trigger = triggerBlock(RELEASE);
    const keys = trigger.split("\n").filter((line) => /^ {2}[\w-]+:/.test(line)).map((line) => line.trim().split(":")[0]);
    assert.deepEqual(keys, ["workflow_dispatch"], "no other event can start staging");
    for (const input of ["tag", "commit"]) {
      assert.match(trigger, new RegExp(`^      ${input}:\\n        description: .+\\n        required: true\\n        type: string$`, "m"));
    }
    assert.match(RELEASE, /^run-name: 'stage \$\{\{ inputs\.tag \}\} @ \$\{\{ inputs\.commit \}\}'$/m);
    assert.equal(runName(TAG, SHA), `stage ${TAG} @ ${SHA}`);
  });

  it("keeps the publishing authority: hosted runner, stage-only permissions, no npm publish", () => {
    const job = RELEASE.split("\njobs:")[1];
    assert.match(job, /runs-on: ubuntu-latest/);
    assert.match(job, /permissions:\n      contents: read\n      actions: read\n      id-token: write/);
    assert.match(job, /run: npm stage publish --access public --tag "\$DIST_TAG"/);
    assert.doesNotMatch(RELEASE, /npm publish/);
    assert.match(RELEASE, /run: npm install -g npm@11/, "verified npm major retained");
    const steps = RELEASE.split("\n").filter((line) => line.startsWith("      - name: "));
    assert.deepEqual(steps.slice(0, 4), [
      "      - name: Checkout",
      "      - name: Require the approved tag and commit",
      "      - name: Refuse a second staging of this tag and commit",
      "      - name: Require an approved branch and successful CI for this exact commit",
    ]);
    assert.equal(steps.at(-1), "      - name: Stage publish", "staging stays the last step");
    for (const gate of [
      "Audit installed dependencies",
      "Build both artifacts",
      "Test native and standalone operations",
      "Verify generated artifacts and compatibility types",
      "Verify package documentation links against the actual release refs",
      "Verify both independent tarball installs",
      "Require the exact published MCP version before dsh staging",
    ]) {
      assert.ok(steps.some((step) => step.includes(gate)), `${gate} retained`);
    }
    assert.match(RELEASE, /node scripts\/check-package-guide-refs\.mjs "\$GITHUB_REF_NAME"/);
    const manifest = stepScript("Verify tag version matches the package manifest");
    assert.match(manifest, /manifest_name=\$\(node -p "require\('\.\/\$\{PKG_DIR\}\/package\.json'\)\.name"\)/);
    assert.match(manifest, /"\$manifest_name" != "\$PKG_NAME"/, "the manifest must name the package the tag selects");
  });
});

/** Extract one step's `run:` block from the workflow without a YAML library. */
function stepScript(name: string): string {
  const lines = RELEASE.split("\n");
  const start = lines.indexOf(`      - name: ${name}`);
  assert.ok(start > 0, `release.yml has a step named ${name}`);
  const run = lines.indexOf("        run: |", start);
  assert.ok(run > start, `${name} has a run block`);
  const body: string[] = [];
  for (const line of lines.slice(run + 1)) {
    if (line === "" || line.startsWith("          ")) body.push(line.slice(10));
    else break;
  }
  return `${body.join("\n")}\n`;
}

async function scratch(t: { after: (fn: () => Promise<void>) => void }, prefix: string) {
  const root = await mkdtemp(join(tmpdir(), prefix));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

/** Puts stubbed gh and npm first on PATH; returns the environment and the call log. */
async function stubbedBin(t: { after: (fn: () => Promise<void>) => void }, scenario: unknown, extraEnv: Record<string, string> = {}) {
  const dir = await scratch(t, "dispatch-stub-");
  const bin = join(dir, "bin");
  await mkdir(bin);
  const log = join(dir, "calls.log");
  const scenarioPath = join(dir, "scenario.json");
  await writeFile(log, "");
  await writeFile(scenarioPath, JSON.stringify(scenario));
  for (const [name, stub] of [
    ["gh", GH_STUB],
    ["npm", NPM_STUB],
  ] as const) {
    const path = join(bin, name);
    await writeFile(path, `#!/bin/sh\nexec "${process.execPath}" "${stub}" "$@"\n`);
    await chmod(path, 0o755);
  }
  return {
    dir,
    log,
    env: {
      PATH: `${bin}${process.env.PATH ? `:${process.env.PATH}` : ""}`,
      HOME: dir,
      GH_STUB_SCENARIO: scenarioPath,
      GH_STUB_LOG: log,
      ...extraEnv,
    },
  };
}

const calls = async (log: string) =>
  (await readFile(log, "utf8"))
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as string[]);
const output = (result: { stdout: string; stderr: string }) => `${result.stdout}${result.stderr}`;
const headSha = () => execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();

describe("release.yml: the dispatch steps, executed with a stubbed gh", () => {
  it("requires a tag ref that equals the approved tag, a full SHA and a matching checkout", async (t) => {
    const { env } = await stubbedBin(t, {});
    const script = stepScript("Require the approved tag and commit");
    const base = { REF_TYPE: "tag", REF_NAME: TAG, APPROVED_TAG: TAG, APPROVED_COMMIT: headSha() };
    const execute = (over: Record<string, string>) =>
      spawnSync("bash", ["-c", script], { cwd: ROOT, env: { ...env, ...base, ...over }, encoding: "utf8" });
    const ok = execute({});
    assert.equal(ok.status, 0, `matching tag and commit pass: ${output(ok)}`);
    const cases: Array<[Record<string, string>, RegExp]> = [
      [{ REF_TYPE: "branch", REF_NAME: "main" }, /runs only on a package tag, not on the branch 'main'/],
      [{ REF_TYPE: "tag", REF_NAME: "mcp-v0.27.0" }, /Dispatch ref 'mcp-v0\.27\.0' is not the approved tag 'pi-v0\.27\.0'/],
      [{ APPROVED_COMMIT: "21ff11d" }, /not a full 40-character commit SHA/],
      [{ APPROVED_COMMIT: MOVED }, /Tag 'pi-v0\.27\.0' checks out [0-9a-f]{40}, not the approved commit/],
    ];
    for (const [over, pattern] of cases) {
      const result = execute(over);
      assert.equal(result.status, 1, JSON.stringify(over));
      assert.match(result.stdout, pattern, "::error:: lines go to stdout");
    }
  });

  const GUARD = "Refuse a second staging of this tag and commit";
  const self = 900;
  const other = (over: Partial<Run> = {}) => ({ databaseId: 901, headBranch: TAG, headSha: SHA, status: "completed", conclusion: "success", ...over });

  async function guard(t: { after: (fn: () => Promise<void>) => void }, scenario: object, attempt = "1") {
    const { env, log } = await stubbedBin(t, scenario);
    const result = spawnSync("bash", ["-c", stepScript(GUARD)], {
      cwd: ROOT,
      env: { ...env, GITHUB_RUN_ID: String(self), GITHUB_RUN_ATTEMPT: attempt, GITHUB_REPOSITORY: REPO, GH_TOKEN: "stub", APPROVED_TAG: TAG, APPROVED_COMMIT: SHA },
      encoding: "utf8",
    });
    return { ...result, out: output(result), calls: await calls(log) };
  }
  const views = (id: number, attempts: Array<string | null>) => ({ [id]: { attempt: attempts.length, jobs: [{ steps: step(attempts.at(-1) ?? null) }], attempts: attempts.map((c) => ({ jobs: [{ steps: step(c) }] })) } });

  it("refuses a re-run, whatever the earlier attempt did", async (t) => {
    const rerun = await guard(t, {}, "2");
    assert.equal(rerun.status, 1);
    assert.match(rerun.out, /This is attempt 2 of run 900\. A re-run is not a dispatch\./);
    assert.equal(rerun.calls.length, 0, "a re-run is refused before any lookup");
  });

  it("identifies a dispatch by commit and either tag or run name, never by another package's run", async (t) => {
    const allowed = await guard(t, {});
    assert.equal(allowed.status, 0, `no other run: allowed (${allowed.out})`);
    assert.match(allowed.calls[0].join(" "), /run list --repo Curio-Data\/pi-intelli-search --workflow release.yml --event workflow_dispatch --commit/);
    assert.equal(allowed.calls[0][allowed.calls[0].indexOf("--limit") + 1], "100");

    const byTitle = await guard(t, { releaseRuns: [other({ headBranch: null, displayTitle: runName(TAG, SHA) })] });
    assert.equal(byTitle.status, 1, "a run GitHub reports without the tag name is still found by its run-name title");
    assert.match(byTitle.out, /Run 901 already staged pi-v0\.27\.0 at .* do not stage it again\./);

    const siblingPackage = await guard(t, { releaseRuns: [other({ headBranch: "mcp-v0.27.0" })] });
    assert.equal(siblingPackage.status, 0, "the MCP tag shares the commit but is another package's run");
    const movedTag = await guard(t, { releaseRuns: [other({ headSha: MOVED })] });
    assert.equal(movedTag.status, 0, "this tag at another commit is another run");
    const ownOnly = await guard(t, { releaseRuns: [other({ databaseId: self })] });
    assert.equal(ownOnly.status, 0, "this run's own ID is not a duplicate");
  });

  it("refuses an active, succeeded or truncated history, and a stage step that ended any way but skipped", async (t) => {
    const active = await guard(t, { releaseRuns: [other({ status: "in_progress", conclusion: null })] });
    assert.equal(active.status, 1);
    assert.match(active.out, /Run 901 for pi-v0\.27\.0 at .* is in_progress\. Wait for it; this tag is not staged in parallel\./);

    const succeeded = await guard(t, { releaseRuns: [other({})] });
    assert.equal(succeeded.status, 1);
    assert.match(succeeded.out, /Run 901 already staged pi-v0\.27\.0 at .*\. Check the package's state on npmjs\.com; do not stage it again\./);
    assert.ok(!succeeded.calls.some((args) => args[0] === "run" && args[1] === "view"), "a succeeded run needs no step lookup");

    const full = Array.from({ length: 100 }, (_, i) => other({ databaseId: 1000 + i, headBranch: `other-${i}` }));
    const truncated = await guard(t, { releaseRuns: full });
    assert.equal(truncated.status, 1);
    assert.match(truncated.out, /The newest 100 dispatch runs at .* fill the page, so an earlier staging of pi-v0\.27\.0 cannot be ruled out\./);

    const failedThenStaged = await guard(t, { releaseRuns: [other({ conclusion: "failure" })], runViews: views(901, ["success", "skipped"]) });
    assert.equal(failedThenStaged.status, 1, "an earlier attempt staged, although the latest did not");
    assert.match(failedThenStaged.out, /Run 901 already staged pi-v0\.27\.0 at .* in an earlier attempt/);

    for (const conclusion of ["failure", "cancelled", "timed_out"]) {
      const undecided = await guard(t, { releaseRuns: [other({ conclusion: "failure" })], runViews: views(901, ["skipped", conclusion]) });
      assert.equal(undecided.status, 1, `Stage publish ${conclusion} is unknown, not "before staging"`);
      assert.match(undecided.out, new RegExp(`Run 901 ended a Stage publish attempt as ${conclusion}, so pi-v0\\.27\\.0 at .* may already be staged\\. Check npmjs\\.com's Staged Packages tab before any new dispatch; nothing is staged from this run\\.`));
    }

    const notStaged = await guard(t, { releaseRuns: [other({ conclusion: "failure" })], runViews: views(901, ["skipped", "skipped"]) });
    assert.equal(notStaged.status, 0, `every attempt skipped the step: a fresh dispatch is allowed (${notStaged.out})`);
    for (const missing of [{ jobs: [] }, { jobs: [{ steps: null }] }]) {
      const noJobs = await guard(t, { releaseRuns: [other({ conclusion: "failure" })], runViews: { 901: { ...missing, attempt: 1 } } });
      assert.equal(noJobs.status, 0, `a run whose job never started staged nothing (${JSON.stringify(missing)}): ${noJobs.out}`);
    }
  });

  it("selects exact-commit CI exactly as the unchanged workflow step does, on the same runs", async (t) => {
    // The step's own jq filter, lifted from release.yml and run on each fixture.
    const ciStep = stepScript("Require an approved branch and successful CI for this exact commit");
    const filter = /branch=\$\(printf '%s' "\$runs" \| jq -r '([^']+)'\)/.exec(ciStep)?.[1];
    assert.ok(filter, "the CI step still selects its branch with jq");
    const fixtures: Run[][] = [
      [ciRun(1, { headBranch: "main" })],
      [ciRun(1, { headBranch: "feature/x" })],
      [ciRun(1, { conclusion: "failure" })],
      [ciRun(1, { status: "in_progress", conclusion: null })],
      [ciRun(1, { conclusion: "failure", headBranch: "main" }), ciRun(2)],
      [ciRun(1), ciRun(2, { conclusion: "failure", headBranch: "main" })],
      [],
    ];
    for (const runs of fixtures) {
      const { env } = await stubbedBin(t, {});
      const workflow = spawnSync("jq", ["-r", filter], { input: JSON.stringify(runs), encoding: "utf8", env }).stdout.trim();
      const library = selectCiBranch(runs)?.headBranch ?? "";
      assert.equal(library, workflow, JSON.stringify(runs));
    }
  });
});

describe("host-side contract: tag, commit and repository selection", () => {
  it("selects the package, directory and version from each package tag", () => {
    assert.deepEqual(selectPackage("pi-v0.27.0"), { pkg: "pi", version: "0.27.0", ...PACKAGES.pi });
    assert.deepEqual(selectPackage("mcp-v0.27.1"), { pkg: "mcp", version: "0.27.1", ...PACKAGES.mcp });
    assert.deepEqual(selectPackage("dsh-v0.28.0-alpha.0"), { pkg: "dsh", version: "0.28.0-alpha.0", ...PACKAGES.dsh });
  });

  it("rejects branch refs, historical tags and anything else before any command runs", async () => {
    for (const bad of ["main", "release/0.27.0", "v0.14.0", "pi-0.27.0", "pi-vX.Y.Z", "pi-v0.27", "PI-V0.27.0", SHA, "refs/tags/pi-v0.27.0", ""]) {
      const { deps, calls } = fake();
      await expectRejection(dispatchRelease({ tag: bad, approvedCommit: SHA }, deps), EXIT.rejected, /is not a package release tag/);
      assert.equal(calls.git.length + calls.gh.length, 0, `${bad}: nothing runs`);
    }
    assert.throws(() => selectPackage(undefined as unknown as string), /is not a package release tag/);
  });

  it("requires a full approved commit SHA and sends the lower-case form to one repository", async () => {
    for (const bad of ["21ff11d", `${SHA}0`, "zz", ""]) {
      const { deps, calls } = fake();
      await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: bad }, deps), EXIT.rejected, /not a full 40-character commit SHA/);
      assert.equal(calls.git.length + calls.gh.length, 0);
    }
    const { deps, calls } = fake();
    await dispatchRelease({ tag: TAG, approvedCommit: SHA.toUpperCase(), waitMs: 0 }, deps);
    assert.equal(calls.dispatches, 1, "an uppercase SHA names the same commit");
    assert.deepEqual(dispatchCall(calls), [
      "workflow", "run", "release.yml", "--ref", TAG, "-f", `tag=${TAG}`, "-f", `commit=${SHA}`, "--repo", REPO,
    ]);
  });

  it("requires the remote tag to exist and to name the approved commit", async () => {
    const missing = fake({ tags: {} });
    await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA }, missing.deps), EXIT.rejected, /Tag pi-v0\.27\.0 does not exist on origin/);
    assert.equal(missing.calls.dispatches, 0);

    const moved = fake({ tags: { [TAG]: MOVED } });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, moved.deps),
      EXIT.rejected,
      new RegExp(`Tag pi-v0\\.27\\.0 points at ${MOVED} on origin, not at the approved commit ${SHA}\\. The tag and the approval must name one commit\\.`),
    );
    assert.equal(moved.calls.dispatches, 0);
    assert.equal(moved.calls.gh.length, 0, "nothing is asked of GitHub for a tag that is not the approved one");
  });

  it("reads an annotated tag by its peeled commit", async () => {
    const object = "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678";
    assert.equal(remoteTagCommit(`${object}\trefs/tags/pi-v0.27.0\n${SHA}\trefs/tags/pi-v0.27.0^{}\n`, "pi-v0.27.0"), SHA, "annotated");
    assert.equal(remoteTagCommit(`${SHA}\trefs/tags/pi-v0.27.0\n`, "pi-v0.27.0"), SHA, "lightweight");
    assert.throws(() => remoteTagCommit("", "pi-v0.27.0"), /does not exist on origin/);
    const { deps, calls } = fake({ tags: { [TAG]: [object, SHA] } });
    await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 0 }, deps);
    assert.equal(calls.dispatches, 1);
  });

  it("binds every GitHub query and the request to the repository named by origin", async () => {
    assert.deepEqual(githubRepository("git@github.com:Curio-Data/pi-intelli-search.git"), { owner: "Curio-Data", repo: "pi-intelli-search" });
    assert.deepEqual(githubRepository("https://github.com/Curio-Data/pi-intelli-search"), { owner: "Curio-Data", repo: "pi-intelli-search" });
    assert.deepEqual(githubRepository("ssh://git@github.com/Curio-Data/pi-intelli-search.git"), { owner: "Curio-Data", repo: "pi-intelli-search" });
    assert.equal(githubRepository("/srv/secure/repos/CURIO/pi-intelli-search"), null, "a local path is not a GitHub repository");
    assert.equal(githubRepository("git@gitlab.com:curio/pi-intelli-search.git"), null);
    assert.equal(githubRepository(undefined), null);

    for (const originUrl of ["git@gitlab.com:curio/pi-intelli-search.git", "/srv/secure/repos/CURIO/pi-intelli-search"]) {
      const { deps, calls } = fake({ originUrl });
      await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA }, deps), EXIT.rejected, /origin is not a GitHub repository, so there is one repository to dispatch in and it is not this one\./);
      assert.equal(calls.gh.length + calls.dispatches, 0, `${originUrl}: GitHub is not asked anything`);
    }
    // The fake's own guards fail any gh call without `--repo Curio-Data/pi-intelli-search`;
    // a full eligible pass therefore proves every query and the request are bound.
    const { deps, calls } = fake({ dispatchOutput: `${RUN_URL(77)}\n`, runViews: { 77: view(77) } });
    await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 0 }, deps);
    assert.ok(calls.gh.length >= 5, "several queries ran");
    assert.ok(calls.gh.every((args) => args.includes("--repo") || args[0] === "api"), "each gh call names the repository");
  });
});

describe("host-side contract: earlier dispatches are reconciled before anything needed only for a new request", () => {
  it("reports an active or finished run before the checkout, CI or registry checks", async () => {
    const active = fake({ releaseRuns: [run(1, { status: "in_progress", conclusion: null })], head: MOVED, ciRuns: [] });
    const rejection = await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, active.deps),
      EXIT.alreadyDispatched,
      /A staging run for pi-v0\.27\.0 at .* is already in progress: .*runs\/1 \(in_progress, no conclusion\)\. Wait for it\./,
    );
    assert.equal(active.calls.dispatches, 0);
    assert.equal(rejection.facts.head, undefined, "the checkout was never consulted");
    assert.ok(!active.calls.gh.some((args) => args.includes("ci.yml")), "CI was not asked");
    assert.deepEqual(active.calls.git.map((args) => args[0]), ["ls-remote", "config"], "only the tag and the repository were read");
  });

  it("identifies a run by commit and either its tag or its run name, never by another package's run or a release event", () => {
    const listed = [run(1), run(2, { headBranch: "mcp-v0.27.0" }), run(3, { headSha: MOVED }), run(4, { event: "release" }), run(5, { headBranch: null, displayTitle: runName(TAG, SHA) })];
    assert.deepEqual(matchingRuns(listed, TAG, SHA).map((r) => r.databaseId), [1, 5], "run 5 is found by the run-name title although GitHub reported no branch");
    assert.deepEqual(matchingRuns([{ ...run(6), headBranch: "main", displayTitle: "pi-v0.27.0" }], TAG, SHA).map((r) => r.databaseId), [], "a release-style title is not the dispatch run name");
  });

  it("classifies a stage step by what it proves: success staged it, skipped proves nothing was staged, anything else is unknown", () => {
    assert.equal(stageState(["success"]), "staged");
    assert.equal(stageState(["skipped", "success"]), "staged");
    assert.equal(stageState(["skipped", "skipped"]), "not-staged");
    assert.equal(stageState([]), "not-staged", "the job never started");
    for (const conclusion of ["failure", "cancelled", "timed_out"]) {
      assert.equal(stageState(["skipped", conclusion]), "unknown", conclusion);
      assert.equal(stageState([conclusion]), "unknown", conclusion);
    }
  });

  it("refuses after a success in any attempt, and inspects every attempt of a failed run", async () => {
    const cases: Array<[Fixture, RegExp]> = [
      [{ releaseRuns: [failed(1)], runViews: { 1: stagedView(1, "success", "skipped") } }, /was staged by .*runs\/1 \(completed, failure\)\. That is an earlier event: the version is now awaiting approval, already public or rejected on npmjs\.com\./],
      [{ releaseRuns: [failed(1)], runViews: { 1: stagedView(1, "skipped", "success") } }, /was staged by .*runs\/1/],
    ];
    for (const [fixture, pattern] of cases) {
      const { deps, calls } = fake({ published: { "@curio-data/pi-intelli-search@0.27.0": null }, ...fixture });
      await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA }, deps), EXIT.alreadyDispatched, pattern);
      assert.equal(calls.dispatches, 0);
      assert.equal(calls.receipts.length, 0, "a refusal writes no receipt");
    }
    // A succeeded run whose version is already public ends the matter.
    const publicCase = fake({ releaseRuns: [run(1)], published: { "@curio-data/pi-intelli-search@0.27.0": "0.27.0" } });
    const rejection = await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA }, publicCase.deps), EXIT.alreadyDispatched, /already public on npm/);
    assert.equal(rejection.facts.published, "0.27.0");
    assert.deepEqual(publicCase.calls.npm, ["@curio-data/pi-intelli-search@0.27.0"]);

    const earlier = fake({ releaseRuns: [failed(1)], runViews: { 1: stagedView(1, "skipped", "skipped") } });
    await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA }, earlier.deps), EXIT.alreadyDispatched, /failed before its Stage publish step ran/);
    assert.deepEqual(
      earlier.calls.gh.filter((args) => args[0] === "run" && args[1] === "view").map((args) => (args.includes("--attempt") ? `attempt ${args[args.indexOf("--attempt") + 1]}` : "latest")),
      ["latest", "attempt 1"],
      "the latest attempt and every earlier one are inspected",
    );
  });

  it("treats a failed, cancelled or timed-out stage step as unknown, and never offers a plain retry for it", async () => {
    for (const conclusion of ["failure", "cancelled", "timed_out"]) {
      const { deps, calls } = fake({ releaseRuns: [failed(1)], runViews: { 1: stagedView(1, "skipped", conclusion) } });
      await expectRejection(
        dispatchRelease({ tag: TAG, approvedCommit: SHA }, deps),
        EXIT.alreadyDispatched,
        new RegExp(`A dispatch for pi-v0\\.27\\.0 at .* ended a Stage publish attempt without succeeding or being skipped: .*runs\\/1 \\(completed, failure\\)\\. The package may already be staged\\. Check @curio-data/pi-intelli-search@0\\.27\\.0 on npmjs\\.com before doing anything else; this command sends nothing\\. Re-run with --retry only after that check\\.`),
        conclusion,
      );
      // An explicit --retry is the maintainer's statement that the registry was checked; it dispatches once.
      const retry = fake({ releaseRuns: [failed(1)], runViews: { 1: stagedView(1, "skipped", conclusion), 9: view(9) }, dispatchOutput: `${RUN_URL(9)}\n` });
      const result = await dispatchRelease({ tag: TAG, approvedCommit: SHA, retry: true, waitMs: 0 }, retry.deps);
      assert.equal(result.url, RUN_URL(9), conclusion);
      assert.equal(retry.calls.dispatches, 1, conclusion);
    }
    for (const missing of [{ jobs: [] }, { jobs: [{ steps: null }] }]) {
      const noJobs = fake({ releaseRuns: [failed(1)], runViews: { 1: { ...missing, attempt: 1 } } });
      await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA }, noJobs.deps), EXIT.alreadyDispatched, /failed before its Stage publish step ran/, JSON.stringify(missing));
    }
  });

  it("checks a run named by a confirmed receipt directly, because a listing can lag or be filtered", async () => {
    const named = fake({ receipts: receiptFor()([{ requestedAt: "2026-12-03T14:00:00.000Z", outcome: "confirmed", run: RUN_URL(31), runId: "31" }]), runViews: { 31: { ...view(31), status: "in_progress", conclusion: null } } });
    await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA }, named.deps), EXIT.alreadyDispatched, /is already in progress: .*runs\/31 \(in_progress, no conclusion\)/);
    assert.ok(named.calls.gh.some((args) => args[0] === "run" && args[1] === "view" && args[2] === "31"), "the receipt's run was looked up");
    const foreign = fake({ receipts: receiptFor()([{ requestedAt: "2026-12-03T14:00:00.000Z", outcome: "confirmed", run: RUN_URL(31), runId: "31" }]), runViews: { 31: view(31, { headSha: MOVED }), 77: view(77) }, dispatchOutput: `${RUN_URL(77)}\n` });
    const result = await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 0 }, foreign.deps);
    assert.equal(result.code, EXIT.confirmed, "a receipt's run for another commit does not block this one");
  });

  it("does not treat a full page of runs as evidence that nothing earlier exists", async () => {
    const page = Array.from({ length: RUN_LIMIT }, (_, index) => run(1000 + index, { headBranch: `other-${index}` }));
    const { deps, calls } = fake({ releaseRuns: page });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, deps),
      EXIT.rejected,
      new RegExp(`The newest ${RUN_LIMIT} dispatch runs at ${SHA} fill the page, so an earlier staging of pi-v0\\.27\\.0 cannot be ruled out\\. Nothing is sent; inspect the Actions page for ${REPO}\\.`),
    );
    assert.equal(calls.dispatches, 0);
    const listed = calls.gh.find((args) => args[0] === "run" && args[1] === "list")!;
    assert.equal(listed[listed.indexOf("--limit") + 1], String(RUN_LIMIT));
  });
});

describe("host-side contract: this host's own requests", () => {
  const at = (outcome: string, extra: Record<string, unknown> = {}) => ({ requestedAt: "2026-12-03T14:00:00.000Z", outcome, ...extra });

  it("does not treat a missing listing as permission to repeat an unresolved request", async () => {
    for (const outcome of ["unconfirmed", "sending", "failed"]) {
      const { deps, calls } = fake({ receipts: receiptFor()([at(outcome, outcome === "failed" ? { error: "gh exited 1" } : {})]) });
      await expectRejection(
        dispatchRelease({ tag: TAG, approvedCommit: SHA }, deps),
        EXIT.unresolvedRequest,
        new RegExp(`A dispatch for pi-v0\\.27\\.0 at ${SHA} was requested from this host at 2026-12-03T14:00:00\\.000Z and is unresolved \\(recorded outcome: ${outcome}${outcome === "failed" ? ": gh exited 1" : ""}\\); no run for it is listed\\. The listing can lag, so this absence is not permission to dispatch again\\..*--commit ${SHA} --repo ${REPO} or the Actions page.*Use --retry only after confirming that no run was created\\.`),
        outcome,
      );
      assert.equal(calls.dispatches, 0, outcome);
      assert.equal(calls.receipts.length, 0, outcome);
    }

    // A settled request is not unresolved: a confirmed one, or one GitHub refused.
    for (const settled of [at("confirmed", { run: RUN_URL(40), runId: "40" }), at("refused", { error: "HTTP 422" })]) {
      const { deps, calls } = fake({ receipts: receiptFor()([settled]), runViews: { 40: view(40, { headSha: MOVED }) } });
      await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 0 }, deps);
      assert.equal(calls.dispatches, 1, settled.outcome);
    }
  });

  it("an unresolved request outranks a listed failure: the maintainer is told about the request, not invited to retry", async () => {
    const earlierFailure = { releaseRuns: [failed(6)], runViews: { 6: stagedView(6, "skipped") } };
    const listed = fake({ ...earlierFailure });
    await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA }, listed.deps), EXIT.alreadyDispatched, /An earlier dispatch .* failed before its Stage publish step ran: .*runs\/6 .* Correct the cause, then re-run with --retry\./);

    const unresolved = fake({ ...earlierFailure, receipts: receiptFor()([at("confirmed", { run: RUN_URL(6), runId: "6" }), at("unconfirmed")]) });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, unresolved.deps),
      EXIT.unresolvedRequest,
      /was requested from this host at 2026-12-03T14:00:00\.000Z and is unresolved \(recorded outcome: unconfirmed\); no run for it is listed\./,
    );
    assert.equal(unresolved.calls.dispatches, 0);
    assert.ok(unresolved.calls.gh.some((args) => args[0] === "run" && args[1] === "view" && args[2] === "6"), "the run the receipt names was still checked");
  });

  it("an unreadable receipt is never overridden, not even by --retry, and a read error is not absence", async () => {
    const unreadable = fake({ receipts: { [`${TAG}.${SHA}`]: {} } });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA, retry: true }, unreadable.deps),
      EXIT.unresolvedRequest,
      /The receipt for pi-v0\.27\.0 at .* \(\/receipts\/pi-v0\.27\.0\.[0-9a-f]{40}\.json\) cannot be read, so an earlier request cannot be ruled out\. Move it aside, keeping it as evidence, and re-run\. --retry does not override this\./,
    );
    assert.equal(unreadable.calls.dispatches, 0);
    for (const malformed of [{ schemaVersion: 1, tag: TAG, commit: SHA, requests: [null] }, { schemaVersion: 1, tag: TAG, commit: SHA, requests: [{ requestedAt: "yesterday" }] }, { schemaVersion: 1, tag: "mcp-v0.27.0", commit: SHA, requests: [at("confirmed")] }]) {
      const { deps, calls } = fake({ receipts: { [`${TAG}.${SHA}`]: malformed } });
      await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA }, deps), EXIT.unresolvedRequest, /cannot be read/, JSON.stringify(malformed));
      assert.equal(calls.dispatches, 0);
    }
    const broken = fake();
    broken.deps.readReceipt = async () => {
      throw new Error("EACCES: permission denied");
    };
    const failure = (await dispatchRelease({ tag: TAG, approvedCommit: SHA }, broken.deps).then(
      () => null,
      (error: Error) => error,
    )) as Error | null;
    assert.match(failure?.message ?? "", /EACCES/, "a read error is a failed check, which the CLI reports as a refusal");
    assert.equal(broken.calls.dispatches, 0);
  });

  it("needs --retry after a listed failure before staging, then dispatches once", async () => {
    const failedFixture: Fixture = { releaseRuns: [failed(1)], runViews: { 1: stagedView(1, "skipped") }, dispatchOutput: `${RUN_URL(2)}\n` };
    const first = fake(failedFixture);
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, first.deps),
      EXIT.alreadyDispatched,
      /An earlier dispatch for pi-v0\.27\.0 at .* failed before its Stage publish step ran: .*runs\/1 \(completed, failure\)\. Correct the cause, then re-run with --retry\./,
    );
    assert.equal(first.calls.dispatches, 0);

    const again = fake({ ...failedFixture, runViews: { ...failedFixture.runViews, 2: view(2) } });
    const result = await dispatchRelease({ tag: TAG, approvedCommit: SHA, retry: true, waitMs: 0 }, again.deps);
    assert.equal(result.url, RUN_URL(2));
    assert.equal(again.calls.dispatches, 1);
    assert.deepEqual(again.calls.receipts[0].record.requests, [at("sending", { requestedAt: "2026-12-03T15:00:00.000Z" })], "the earlier receipt, if any, is kept and the new request is appended");
  });
});

describe("host-side contract: checks needed only to make a new request", () => {
  it("requires the checkout, the tag and the approval to name one commit", async () => {
    const elsewhere = fake({ head: MOVED });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, elsewhere.deps),
      EXIT.rejected,
      new RegExp(`The checked-out commit is ${MOVED}, not the approved commit ${SHA}, so the checkout, the tag and the approval do not name one commit\\. Run this from a checkout at ${SHA}\\.`),
    );
    assert.equal(elsewhere.calls.dispatches, 0);
  });

  it("requires the manifest at the commit to carry the tag's version and the selected package's name", async () => {
    const version = fake({ manifests: { "package.json": "0.27.1", "packages/mcp/package.json": "0.27.1", "plugins/dsh/package.json": "0.27.1" } });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, version.deps),
      EXIT.rejected,
      /Tag pi-v0\.27\.0 names version 0\.27\.0, but package\.json at .* is 0\.27\.1\./,
    );
    const name = fake({ manifestNames: { "package.json": "@curio-data/other-package" } });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, name.deps),
      EXIT.rejected,
      /package\.json at .* names '@curio-data\/other-package', not '@curio-data\/pi-intelli-search', the package this tag selects\./,
    );
    const dsh = fake({ tags: { "dsh-v0.27.0": SHA }, manifests: { "package.json": "0.27.0", "packages/mcp/package.json": "0.27.0", "plugins/dsh/package.json": "0.28.0" } });
    await expectRejection(dispatchRelease({ tag: "dsh-v0.27.0", approvedCommit: SHA }, dsh.deps), EXIT.rejected, /plugins\/dsh\/package\.json at .* is 0\.28\.0/);
    for (const fixture of [version, name, dsh]) assert.equal(fixture.calls.dispatches, 0);
  });

  it("reads the on: block of the workflow: a job named workflow_dispatch is not a trigger", () => {
    const jobNotTrigger = "name: x\non:\n  push:\n    branches: [main]\njobs:\n  workflow_dispatch:\n    runs-on: ubuntu-latest\n    steps:\n      - run: true\n";
    assert.equal(hasDispatchTrigger(jobNotTrigger), false);
    assert.equal(hasDispatchTrigger("on: [push, workflow_dispatch]\njobs: {}\n"), true, "the flow form");
    assert.equal(hasDispatchTrigger("on:\n  workflow_dispatch:\n    inputs: {}\njobs: {}\n"), true);
    assert.equal(hasDispatchTrigger(RELEASE_EVENT_WORKFLOW), false);
    assert.equal(triggerBlock("a: 1\non:\n  push:\n    branches: [x]\n  # comment\n\nenv:\n  A: b\n").split("\n").length, 5, "the block ends at the next top-level key");
  });

  it("refuses a tag whose workflow predates the trigger, a default branch without it, and an unregistered or disabled workflow", async () => {
    const oldTag = fake({ workflowAtTag: RELEASE_EVENT_WORKFLOW });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, oldTag.deps),
      EXIT.rejected,
      /release\.yml at tag pi-v0\.27\.0 does not start on workflow_dispatch, so this tag cannot be dispatched\. Dispatch uses the workflow file at the selected ref, and a tag cut before the trigger existed does not gain it\./,
    );
    assert.equal(oldTag.calls.dispatches, 0);

    const oldMain = fake({ workflowOnMain: RELEASE_EVENT_WORKFLOW });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, oldMain.deps),
      EXIT.rejected,
      /release\.yml on the default branch main does not start on workflow_dispatch\. Land the release-tooling change on main before the first dispatched tag\./,
    );
    assert.ok(oldMain.calls.git.some((args) => args.join(" ") === "fetch --quiet --no-tags origin main"), "the default branch is read from origin");
    assert.ok(oldMain.calls.git.some((args) => args[0] === "show" && args[1] === "FETCH_HEAD:.github/workflows/release.yml"));

    const unregistered = fake({ workflowId: null });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, unregistered.deps),
      EXIT.rejected,
      new RegExp(`GitHub does not list release\\.yml for ${REPO}: .*HTTP 404`),
    );
    assert.deepEqual(unregistered.calls.gh.find((args) => args[0] === "api"), ["api", `repos/${REPO}/actions/workflows/release.yml`], "looked up by filename in the bound repository");

    const disabled = fake({ workflowState: "disabled_manually" });
    await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA }, disabled.deps), EXIT.rejected, new RegExp(`release\\.yml on ${REPO} is disabled_manually, not active\\. Re-enable it before dispatching\\.`));
    for (const fixture of [oldTag, oldMain, unregistered, disabled]) assert.equal(fixture.calls.dispatches, 0);
  });

  it("mirrors release.yml: the newest eligible-branch run for the commit must be a success", () => {
    const green = ciRun(1, { headBranch: "main" });
    assert.equal(selectCiBranch([green])?.headBranch, "main");
    assert.equal(selectCiBranch([ciRun(1, { headBranch: "feature/x" })]), null, "another branch is not eligible");
    assert.equal(selectCiBranch([ciRun(1, { conclusion: "failure" })]), null, "red");
    assert.equal(selectCiBranch([ciRun(1, { status: "in_progress", conclusion: null })]), null, "still running");
    assert.equal(selectCiBranch([ciRun(1, { conclusion: "failure", headBranch: "main" }), ciRun(2)]), null, "the newest eligible run is red");
    assert.equal(selectCiBranch([ciRun(1), ciRun(2, { conclusion: "failure", headBranch: "main" })])?.headBranch, "release/0.27.0", "an older red main run does not hide a newer green release run");
    assert.equal(selectCiBranch([]), null);
  });

  it("refuses to dispatch without successful exact-commit CI on an eligible branch", async () => {
    for (const [ciRuns, pattern] of [
      [[], /No successful push run of ci\.yml on .* for main or a release\/\*\* branch \(runs seen: none\)\. Wait for exact-commit CI before staging\./],
      [[ciRun(1, { headBranch: "feature/explicit-release-dispatch" })], /runs seen: feature\/explicit-release-dispatch: completed\/success/],
      [[ciRun(1, { conclusion: "failure" })], /runs seen: release\/0\.27\.0: completed\/failure/],
      [[ciRun(1, { status: "queued", conclusion: null })], /runs seen: release\/0\.27\.0: queued\/-/],
    ] as Array<[Run[], RegExp]>) {
      const { deps, calls } = fake({ ciRuns });
      await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA }, deps), EXIT.rejected, pattern);
      assert.equal(calls.dispatches, 0);
      const query = calls.gh.find((args) => args[0] === "run" && args.includes("ci.yml"))!;
      assert.ok(query.includes("--event") && query.includes("push"), "push runs only");
      assert.ok(query.includes("--commit") && query.includes(SHA), "for the exact commit");
    }
  });

  it("proves ancestry against the fetched tip, and names a CI branch that no longer exists", async () => {
    const { deps, calls } = fake({ notAncestor: true });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, deps),
      EXIT.rejected,
      new RegExp(`${SHA} is not on the fetched tip of release/0\\.27\\.0: merge-base: not an ancestor`),
    );
    assert.equal(calls.dispatches, 0);
    assert.deepEqual(calls.git.filter((args) => args[0] === "fetch").map((args) => args.at(-1)), ["main", "release/0.27.0"]);
    assert.deepEqual(calls.git.filter((args) => args[0] === "rev-parse").at(-1), ["rev-parse", "FETCH_HEAD"], "the tip is read from the fetch, not from a remote-tracking ref");

    const deleted = fake({ fetchError: { "release/0.27.0": "fatal: couldn't find remote ref release/0.27.0" } });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, deleted.deps),
      EXIT.rejected,
      /Could not fetch the CI branch release\/0\.27\.0 from origin\. release\.yml requires it to exist; a release branch deleted after its merge cannot be staged: fatal: couldn't find remote ref release\/0\.27\.0/,
    );
    assert.equal(deleted.calls.dispatches, 0);
  });

  it("keeps the release order: native needs a matching MCP minor, dsh needs its public MCP pin", async () => {
    const minors = fake({ manifests: { "package.json": "0.27.0", "packages/mcp/package.json": "0.26.9", "plugins/dsh/package.json": "0.26.9" } });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA }, minors.deps),
      EXIT.rejected,
      /Native 0\.27\.0 and MCP 0\.26\.9 at .* do not share a minor version\. Fix the manifests on a new commit and tag that\./,
    );
    const prerelease = fake({
      tags: { "pi-v0.27.0-rc.1": SHA },
      manifests: { "package.json": "0.27.0-rc.1", "packages/mcp/package.json": "0.27.0", "plugins/dsh/package.json": "0.27.0" },
    });
    await dispatchRelease({ tag: "pi-v0.27.0-rc.1", approvedCommit: SHA, waitMs: 0 }, prerelease.deps);
    assert.equal(prerelease.calls.dispatches, 1, "a prerelease suffix is not part of the minor");

    const dsh = "dsh-v0.27.0";
    const unpublished = fake({ tags: { [dsh]: SHA }, published: {} });
    await expectRejection(
      dispatchRelease({ tag: dsh, approvedCommit: SHA }, unpublished.deps),
      EXIT.rejected,
      /dsh 0\.27\.0 stages only after its exact MCP pin is public: @curio-data\/mcp-intelli-search@0\.27\.0 is not on the public registry \(npm view returned nothing\)\. Publish MCP first\./,
    );
    assert.deepEqual(unpublished.calls.npm, ["@curio-data/mcp-intelli-search@0.27.0"]);
    assert.equal(unpublished.calls.dispatches, 0);
    const older = fake({ tags: { [dsh]: SHA }, published: { "@curio-data/mcp-intelli-search@0.27.0": "0.26.0" } });
    await expectRejection(dispatchRelease({ tag: dsh, approvedCommit: SHA }, older.deps), EXIT.rejected, /npm view returned 0\.26\.0/);
    const unmirrored = fake({
      tags: { [dsh]: SHA },
      published: { "@curio-data/mcp-intelli-search@0.27.0": "0.27.0" },
      manifests: { "package.json": "0.27.0", "packages/mcp/package.json": "0.26.0", "plugins/dsh/package.json": "0.27.0" },
    });
    await expectRejection(
      dispatchRelease({ tag: dsh, approvedCommit: SHA }, unmirrored.deps),
      EXIT.rejected,
      /The MCP manifest at .* is 0\.26\.0, not 0\.27\.0\. The dsh bundle launches the exact MCP version it mirrors\./,
    );
    // A registry failure is a failed check, never "not public".
    const outage = fake({ tags: { [dsh]: SHA }, npmError: "EAI_AGAIN registry temporarily unavailable" });
    await expectRejection(dispatchRelease({ tag: dsh, approvedCommit: SHA }, outage.deps), EXIT.rejected, /The public registry could not be queried for the MCP pin: EAI_AGAIN/);

    const ready = fake({ tags: { [dsh]: SHA }, published: { "@curio-data/mcp-intelli-search@0.27.0": "0.27.0" }, runViews: { 5: view(5, { headBranch: dsh, displayTitle: runName(dsh, SHA) }) }, dispatchOutput: `${RUN_URL(5)}\n` });
    const result = await dispatchRelease({ tag: dsh, approvedCommit: SHA, waitMs: 0 }, ready.deps);
    assert.equal(result.url, RUN_URL(5), "MCP public: dsh may stage");
    const mcp = fake({ tags: { "mcp-v0.27.0": SHA } });
    await dispatchRelease({ tag: "mcp-v0.27.0", approvedCommit: SHA, waitMs: 0 }, mcp.deps);
    assert.deepEqual(mcp.calls.npm, [], "MCP and native do not wait for the registry");
  });
});

describe("host-side contract: one request, an identified run, a receipt", () => {
  const ok = (over: Fixture = {}): Fixture => ({ dispatchOutput: `${RUN_URL(77)}\n`, runViews: { 77: view(77) }, ...over });
  const lookupsAfterDispatch = (calls: ReturnType<typeof fake>["calls"]) => {
    const sent = calls.gh.findIndex((args) => args[0] === "workflow");
    return calls.gh.slice(sent + 1).filter((args) => args[0] === "run");
  };

  it("sends exactly one request with the tag as ref and the approval as inputs, then verifies the printed run", async () => {
    const { deps, calls } = fake(ok());
    const result = await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 0 }, deps);
    assert.equal(result.code, EXIT.confirmed);
    assert.equal(result.url, RUN_URL(77));
    assert.equal(calls.dispatches, 1);
    assert.deepEqual(dispatchCall(calls), ["workflow", "run", "release.yml", "--ref", TAG, "-f", `tag=${TAG}`, "-f", `commit=${SHA}`, "--repo", REPO]);
    assert.deepEqual(calls.receipts.map(({ record }) => record.requests.at(-1)), [
      { requestedAt: "2026-12-03T15:00:00.000Z", outcome: "sending" },
      { requestedAt: "2026-12-03T15:00:00.000Z", outcome: "confirmed", run: RUN_URL(77), runId: "77" },
    ]);
    const last = calls.gh.at(-1)!;
    assert.deepEqual(last.slice(0, 5), ["run", "view", "77", "--repo", REPO], "the printed run is verified before it is reported");
    assert.equal(calls.sleeps, 0, "a verified printed id needs no polling");
    assert.equal(result.assessment.receipt, null, "the assessment keeps the earlier receipt, not the one this call wrote");
  });

  it("does not take a printed URL on trust: it must be this workflow's run for this tag and commit", async () => {
    const otherPackage = fake(ok({ runViews: { 77: view(77, { headBranch: "mcp-v0.27.0", displayTitle: runName("mcp-v0.27.0", SHA) }) }, releaseListing: [[], [run(78)]] }));
    const result = await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 10_000 }, otherPackage.deps);
    assert.equal(result.url, RUN_URL(78), "falls back to the one new run that is this dispatch's");
    assert.equal(otherPackage.calls.dispatches, 1);
    const otherWorkflow = fake({ dispatchOutput: `${RUN_URL(77)}\n`, runViews: { 77: view(77, { workflowDatabaseId: 111 }) }, releaseListing: [[]] });
    const unconfirmed = await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 0 }, otherWorkflow.deps);
    assert.equal(unconfirmed.code, EXIT.unconfirmed, "a run of another workflow at the same commit is not this dispatch");
  });

  it("confirms a printed run that is not yet readable once the listing shows it, and otherwise gives up honestly", async () => {
    const late = fake({ dispatchOutput: `${RUN_URL(83)}\n`, releaseListing: [[], [run(83)]] });
    const result = await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 10_000 }, late.deps);
    assert.equal(result.url, RUN_URL(83));
    assert.equal(late.calls.sleeps, 0, "the first listing after the request already showed it");

    const invisible = fake({ dispatchOutput: `${RUN_URL(84)}\n`, releaseListing: [[]] });
    const givenUp = await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 10_000, pollMs: 4_000 }, invisible.deps);
    assert.equal(givenUp.code, EXIT.unconfirmed);
    assert.equal(invisible.calls.sleeps, 3, "4 s and 8 s polled, the last sleep shortened to the 10 s wait");
    assert.equal(invisible.calls.dispatches, 1, "a printed id that never appears never causes a second request");
  });

  it("polls for a delayed listing and reports the run once it appears, without repeating the request", async () => {
    const { deps, calls } = fake({ releaseListing: [[], [], [run(79)]] });
    const result = await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 10_000, pollMs: 5_000 }, deps);
    assert.equal(result.code, EXIT.confirmed);
    assert.equal(result.url, RUN_URL(79));
    assert.equal(calls.dispatches, 1);
    assert.equal(calls.sleeps, 1, "one empty poll precedes the listing");
    assert.equal(calls.receipts.at(-1)?.record.requests.at(-1).run, RUN_URL(79));
  });

  it("leaves two new matching runs unconfirmed rather than guessing which one is its own", async () => {
    const { deps, calls } = fake({ releaseListing: [[], [run(80), run(81)]] });
    const result = (await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 10_000 }, deps)) as { code: number; warnings: string[] };
    assert.equal(result.code, EXIT.unconfirmed);
    assert.match(result.warnings[0], /2 new runs match pi-v0\.27\.0 at .* \(.*runs\/80, .*runs\/81\); this request cannot be tied to one of them\./);
    assert.equal(calls.dispatches, 1);
    assert.equal(calls.receipts.at(-1)?.record.requests.at(-1).outcome, "unconfirmed");
  });

  it("reports dispatch unconfirmed when no run is identified in time, and keeps the receipt", async () => {
    const { deps, calls } = fake({ releaseListing: [[]] });
    const result = await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 10_000, pollMs: 4_000 }, deps);
    assert.equal(result.code, EXIT.unconfirmed);
    assert.match(
      result.message ?? "",
      new RegExp(`Dispatch request sent for pi-v0\\.27\\.0 at ${SHA}, but no run was identified within 10 seconds\\. Dispatch is unconfirmed: do not send it again on the basis of this absence\\. Check gh run list --workflow release\\.yml --event workflow_dispatch --commit ${SHA} --repo ${REPO} or the Actions page, then re-run this command without --retry to report the run once it is listed\\.`),
    );
    assert.equal(calls.dispatches, 1);
    assert.deepEqual(calls.receipts.at(-1)?.record.requests, [{ requestedAt: "2026-12-03T15:00:00.000Z", outcome: "unconfirmed" }]);
  });

  it("never reports an older failed run as the retry's own run", async () => {
    const earlier = failed(1);
    const { deps, calls } = fake({ releaseListing: [[earlier], [earlier], [earlier, run(80)]], runViews: { 1: stagedView(1, "skipped") } });
    const result = await dispatchRelease({ tag: TAG, approvedCommit: SHA, retry: true, waitMs: 10_000 }, deps);
    assert.equal(result.url, RUN_URL(80));
    assert.equal(calls.sleeps, 1, "one empty poll, then the new run is listed beside the old one");
    assert.equal(calls.receipts.at(-1)?.record.requests.at(-1).run, RUN_URL(80));
  });

  it("records GitHub's own refusal as a refusal and asks nothing further", async () => {
    const { deps, calls } = fake({ dispatchError: "gh workflow run failed: HTTP 422: workflow does not have workflow_dispatch trigger" });
    await expectRejection(
      dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 10_000 }, deps),
      EXIT.rejected,
      /GitHub refused the dispatch request for pi-v0\.27\.0 at [0-9a-f]{40}, so no run was created: .*HTTP 422/, 
    );
    assert.equal(calls.dispatches, 1);
    assert.equal(calls.receipts.at(-1)?.record.requests.at(-1).outcome, "refused");
    assert.deepEqual(lookupsAfterDispatch(calls), [], "a known refusal is not polled");
  });

  it("reconciles a failed request that GitHub may still have accepted: found is confirmed, missing is unconfirmed", async () => {
    const lost = "gh workflow run failed: fetch failed: ECONNRESET";
    const found = fake({ dispatchError: lost, releaseListing: [[], [run(82)]], runViews: { 82: view(82) } });
    const confirmed = (await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 10_000 }, found.deps)) as { code: number; url: string; warnings: string[] };
    assert.equal(confirmed.code, EXIT.confirmed, "the request was delivered despite the error");
    assert.equal(confirmed.url, RUN_URL(82));
    assert.match(confirmed.warnings[0], /gh workflow run failed, but the request may have been delivered: .*ECONNRESET/);
    assert.equal(found.calls.receipts.at(-1)?.record.requests.at(-1).outcome, "confirmed");

    const missing = fake({ dispatchError: lost, releaseListing: [[]] });
    const unconfirmed = await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 0 }, missing.deps);
    assert.equal(unconfirmed.code, EXIT.unconfirmed, "a lost response is not a known refusal");
    assert.match(unconfirmed.message ?? "", /no run was identified within 0 seconds \(gh reported: .*ECONNRESET\)/);
    assert.equal(missing.calls.receipts.at(-1)?.record.requests.at(-1).outcome, "unconfirmed");
  });

  it("stops before the request when the receipt cannot be written, and only warns afterwards", async () => {
    const first = fake(ok());
    first.deps.writeReceipt = async () => {
      throw new Error("EACCES: permission denied");
    };
    const failure = (await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 0 }, first.deps).then(
      () => null,
      (error: Error) => error,
    )) as Error | null;
    assert.match(failure?.message ?? "", /EACCES: permission denied/);
    assert.equal(first.calls.dispatches, 0, "nothing was sent");

    const second = fake(ok());
    const realWrite = second.deps.writeReceipt;
    second.deps.writeReceipt = async (tag: string, commit: string, record: { requests: Array<Record<string, unknown>> }) => {
      if (second.calls.receipts.length >= 1) throw new Error("EACCES: permission denied");
      return realWrite(tag, commit, record);
    };
    const result = (await dispatchRelease({ tag: TAG, approvedCommit: SHA, waitMs: 0 }, second.deps)) as { code: number; warnings: string[] };
    assert.equal(result.code, EXIT.confirmed, "the run is still confirmed");
    assert.match(result.warnings[0], /The receipt was not updated \(EACCES: permission denied\); keep this output as the record of the request\./);
  });

  it("--check verifies everything and sends nothing", async () => {
    const { deps, calls } = fake(ok());
    const result = await dispatchRelease({ tag: TAG, approvedCommit: SHA, check: true }, deps);
    assert.equal(result.code, EXIT.confirmed);
    assert.equal(result.outcome, "eligible");
    assert.equal(result.assessment.ci.url, RUN_URL(50));
    assert.equal(calls.dispatches, 0);
    assert.equal(calls.receipts.length, 0, "a check writes no receipt");

    const active = fake({ releaseRuns: [run(1, { status: "queued", conclusion: null })] });
    await expectRejection(dispatchRelease({ tag: TAG, approvedCommit: SHA, check: true }, active.deps), EXIT.alreadyDispatched, /already in progress/);
    assert.equal(active.calls.dispatches, 0);
  });

  it("classifies an empty listing as none without inspecting runs", async () => {
    assert.deepEqual(
      await classifyRuns([], { ghJson: async () => { throw new Error("must not be called"); } }),
      { state: "none", runs: [] },
    );
  });
});

describe("dispatch-release.mjs against a real Git repository with stubbed gh and npm", () => {
  const GENV = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
  const GITHUB_ORIGIN = `git@github.com:${REPO}.git`;
  const git = (cwd: string, args: string[]) =>
    execFileSync("git", args, { cwd, encoding: "utf8", env: GENV, stdio: ["ignore", "pipe", "pipe"] }).trim();

  /** `insteadOf` routes a GitHub origin to the local bare repository, so the command's binding to origin runs against real Git with no network. */
  const checkout = (path: string, origin: string) => {
    execFileSync("git", ["init", "--quiet", "-b", "main", path], { env: GENV });
    git(path, ["remote", "add", "origin", GITHUB_ORIGIN]);
    git(path, ["config", `url.${origin}.insteadOf`, GITHUB_ORIGIN]);
  };

  /** A bare origin and a checkout holding an undispatchable 0.14.0 tag and a dispatchable 0.27.0 commit. */
  async function repository(t: { after: (fn: () => Promise<void>) => void }) {
    const root = await scratch(t, "dispatch-repo-");
    const origin = join(root, "origin.git");
    const work = join(root, "work");
    execFileSync("git", ["init", "--quiet", "--bare", "-b", "main", origin], { env: GENV });
    checkout(work, origin);
    const write = async (version: string, workflow: string) => {
      for (const [path, name] of [
        ["package.json", "pi"],
        ["packages/mcp/package.json", "mcp"],
        ["plugins/dsh/package.json", "dsh"],
      ] as const) {
        await mkdir(dirname(join(work, path)), { recursive: true });
        await writeFile(join(work, path), JSON.stringify({ name: `@curio-data/${name}-intelli-search`, version }, null, 2));
      }
      await mkdir(join(work, ".github", "workflows"), { recursive: true });
      await writeFile(join(work, ".github", "workflows", "release.yml"), workflow);
    };
    const commit = (message: string) => {
      git(work, ["add", "-A"]);
      git(work, ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "--quiet", "-m", message]);
      return git(work, ["rev-parse", "HEAD"]);
    };
    await write("0.14.0", RELEASE_EVENT_WORKFLOW);
    const old = commit("historical native release");
    git(work, ["tag", "pi-v0.14.0"]);
    await write("0.27.0", RELEASE);
    const current = commit("candidate");
    git(work, ["tag", TAG]);
    git(work, ["tag", "dsh-v0.27.0"]);
    git(work, ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "tag", "-a", "mcp-v0.27.0", "-m", "MCP 0.27.0"]);
    git(work, ["push", "--quiet", "origin", `${current}:refs/heads/release/0.27.0`]);
    git(work, ["push", "--quiet", "origin", "main", "--tags"]);

    // A second checkout at the historical commit, and a linked worktree at the candidate.
    const stale = join(root, "stale");
    checkout(stale, origin);
    git(stale, ["fetch", "--quiet", "origin"]);
    git(stale, ["checkout", "--quiet", "--detach", old]);
    const linked = join(root, "linked");
    git(work, ["worktree", "add", "--quiet", linked, current]);
    return { root, work, stale, linked, old, current };
  }

  // Every command the CLI may issue: read-only lookups bound to the repository, and at most one dispatch.
  const SHA40 = /^[0-9a-f]{40}$/;
  const ALLOWED: Array<(args: string[]) => boolean> = [
    (args) => args.join(" ") === `api repos/${REPO}/actions/workflows/release.yml`,
    (args) =>
      args[0] === "run" && args[1] === "list" && ["release.yml", "ci.yml"].includes(args[args.indexOf("--workflow") + 1]) &&
      ["workflow_dispatch", "push"].includes(args[args.indexOf("--event") + 1]) && SHA40.test(args[args.indexOf("--commit") + 1]) && args[args.indexOf("--repo") + 1] === REPO,
    (args) =>
      args[0] === "run" && args[1] === "view" && /^\d+$/.test(args[2]) && args.includes("--json") &&
      args[args.indexOf("--repo") + 1] === REPO && (!args.includes("--attempt") || /^\d+$/.test(args[args.indexOf("--attempt") + 1])),
    (args) =>
      args[0] === "workflow" && args[1] === "run" && args[2] === "release.yml" && args[3] === "--ref" &&
      args.includes("-f") && args.some((arg) => /^tag=(pi|mcp|dsh)-v\d+\.\d+\.\d+/.test(arg)) && args.some((arg) => /^commit=[0-9a-f]{40}$/.test(arg)) &&
      args[args.indexOf("--repo") + 1] === REPO,
    (args) =>
      args[0] === "npm" && args.includes("--registry=https://registry.npmjs.org") && args.includes("--@curio-data:registry=https://registry.npmjs.org") &&
      args.includes("--userconfig=/dev/null") && args[4] === "view" && args[6] === "version",
  ];
  const assertAllowed = (list: string[][], note: string) => {
    for (const args of list) assert.ok(ALLOWED.some((allowed) => allowed(args)), `${note}: unexpected command ${JSON.stringify(args)}`);
    assert.ok(list.filter((args) => args[0] === "workflow" && args[1] === "run").length <= 1, `${note}: at most one dispatch`);
  };
  const dispatches = (list: string[][]) => list.filter((args) => args[0] === "workflow" && args[1] === "run");

  const cli = async (
    t: { after: (fn: () => Promise<void>) => void },
    scenario: unknown,
    { args, cwd, receipts, env = {} }: { args: string[]; cwd: string; receipts?: string | false; env?: Record<string, string> },
  ) => {
    const stub = await stubbedBin(t, scenario, env);
    const receiptDir = receipts ?? join(stub.dir, "receipts");
    const result = spawnSync(process.execPath, [CLI, ...args, ...(receipts === false ? [] : ["--receipt-dir", receiptDir])], { cwd, env: stub.env, encoding: "utf8" });
    const list = await calls(stub.log);
    assertAllowed(list, args.join(" "));
    return { ...result, out: output(result), receipts: receiptDir, calls: list };
  };
  const ci = (sha: string) => ({ databaseId: 50, headBranch: "release/0.27.0", headSha: sha, status: "completed", conclusion: "success", url: RUN_URL(50) });
  const listed = (sha: string, id: number, over: Record<string, unknown> = {}) => ({ databaseId: id, headBranch: TAG, headSha: sha, status: "completed", conclusion: "success", url: RUN_URL(id), workflowDatabaseId: WORKFLOW_ID, ...over });
  const dispatchable = (sha: string) => ({ workflowId: WORKFLOW_ID, ciRuns: [ci(sha)], releaseRuns: [] });
  const receiptAt = (dir: string, tag: string, sha: string) => JSON.parse(readFileSync(join(dir, `${tag}.${sha}.json`), "utf8")) as { requests: Array<Record<string, unknown>> };

  it("dispatches an approved tag at its checked-out commit and confirms the printed run", async (t) => {
    const { work, current } = await repository(t);
    const result = await cli(t, { ...dispatchable(current), dispatchOutput: `${RUN_URL(77)}\n`, runViews: { 77: { ...listed(current, 77), event: "workflow_dispatch", displayTitle: runName(TAG, current), workflowDatabaseId: WORKFLOW_ID } } }, { args: [TAG, current], cwd: work });
    assert.equal(result.status, EXIT.confirmed, result.out);
    assert.match(result.stdout, new RegExp(`CONFIRMED: ${RUN_URL(77)}`));
    assert.deepEqual(dispatches(result.calls), [["workflow", "run", "release.yml", "--ref", TAG, "-f", `tag=${TAG}`, "-f", `commit=${current}`, "--repo", REPO]]);
    const saved = receiptAt(result.receipts, TAG, current).requests.at(-1)!;
    assert.match(String(saved.requestedAt), /^2026-\d{2}-\d{2}T\d{2}:\d{2}/, "the request carries its own timestamp");
    assert.deepEqual({ ...saved, requestedAt: "t" }, { requestedAt: "t", outcome: "confirmed", run: RUN_URL(77), runId: "77" });
    assert.match(result.stdout, /exact-commit CI: .*runs\/50 on release\/0\.27\.0/);
  });

  it("reads an annotated tag by its commit and, with --check, sends nothing", async (t) => {
    const { work, current } = await repository(t);
    const result = await cli(t, dispatchable(current), { args: ["mcp-v0.27.0", current, "--check"], cwd: work });
    assert.equal(result.status, EXIT.confirmed, result.out);
    assert.match(result.stdout, /ELIGIBLE: every check passed for mcp-v0\.27\.0 at [0-9a-f]{40}\. Nothing was sent; re-run without --check to dispatch\./);
    assert.equal(dispatches(result.calls).length, 0);
    assert.ok(!existsSync(join(result.receipts, `mcp-v0.27.0.${current}.json`)), "a check writes no receipt");
    assert.ok(result.calls.some((args) => args[0] === "git" || args[0] === "run"), "the stub log records only gh and npm; git is real");
  });

  it("rejects a tag that predates the trigger, a branch, a missing tag, a moved tag, a wrong SHA and a stale checkout without dispatching", async (t) => {
    const { work, stale, old, current } = await repository(t);
    const cases: Array<[unknown, string[], string, number, RegExp]> = [
      [{ ...dispatchable(old) }, ["pi-v0.14.0", old], stale, EXIT.rejected, /REFUSED: release\.yml at tag pi-v0\.14\.0 does not start on workflow_dispatch, so this tag cannot be dispatched\./],
      [{}, ["main", current], work, EXIT.rejected, /REFUSED: 'main' is not a package release tag/],
      [{}, ["dsh-v0.27.1", current], work, EXIT.rejected, /REFUSED: Tag dsh-v0\.27\.1 does not exist on origin/],
      [{}, [TAG, "21ff11d"], work, EXIT.rejected, /REFUSED: Approved commit '21ff11d' is not a full 40-character commit SHA/],
      [{}, [TAG, old], work, EXIT.rejected, new RegExp(`REFUSED: Tag ${TAG} points at ${current} on origin, not at the approved commit ${old}\\.`)],
      [dispatchable(current), [TAG, current], stale, EXIT.rejected, new RegExp(`REFUSED: The checked-out commit is ${old}, not the approved commit ${current}`)],
      [{ workflowId: WORKFLOW_ID, ciRuns: [] }, [TAG, current, "--check"], work, EXIT.rejected, /REFUSED: No successful push run of ci\.yml on .* \(runs seen: none\)/],
      [{ workflowId: null }, [TAG, current, "--check"], work, EXIT.rejected, new RegExp(`REFUSED: GitHub does not list release\\.yml for ${REPO}: .*HTTP 404`)],
      [{}, [TAG, current, "--receipt-dir", "--check"], work, EXIT.rejected, /REFUSED: --receipt-dir needs a value; '--check' is not one\./],
      [{}, [TAG, current, "--wait", "abc"], work, EXIT.rejected, /REFUSED: --wait must be a number of seconds of at least 0, not 'abc'\./],
    ];
    for (const [scenario, args, cwd, code, pattern] of cases) {
      const result = await cli(t, scenario, { args, cwd });
      assert.equal(result.status, code, `${args.join(" ")}\n${result.out}`);
      assert.match(result.out, pattern);
      assert.equal(dispatches(result.calls).length, 0, `${args.join(" ")}: nothing was sent`);
      if (args[0] !== "--help") assert.ok(!existsSync(join(result.receipts, `${args[0]}.${args[1]}.json`)), "a rejection writes no receipt");
    }
    assert.equal(spawnSync(process.execPath, [CLI, "--help"], { encoding: "utf8" }).status, EXIT.confirmed);
  });

  it("waits for the public MCP pin before dsh, naming the public registry explicitly, and refuses duplicates as the workflow does", async (t) => {
    const { work, current } = await repository(t);
    const dsh = "dsh-v0.27.0";
    const unpublished = await cli(t, dispatchable(current), { args: [dsh, current, "--check"], cwd: work });
    assert.equal(unpublished.status, EXIT.rejected);
    assert.match(unpublished.out, /REFUSED: dsh 0\.27\.0 stages only after its exact MCP pin is public: @curio-data\/mcp-intelli-search@0\.27\.0 is not on the public registry \(npm view returned nothing\)\. Publish MCP first\./);
    const published = await cli(t, dispatchable(current), { args: [dsh, current, "--check"], cwd: work, env: { NPM_STUB_VERSION: "0.27.0" } });
    assert.equal(published.status, EXIT.confirmed, published.out);
    assert.equal(dispatches(published.calls).length, 0);

    const active = await cli(t, { ...dispatchable(current), releaseRuns: [listed(current, 5, { status: "in_progress", conclusion: null })] }, { args: [TAG, current], cwd: work });
    assert.equal(active.status, EXIT.alreadyDispatched);
    assert.match(active.out, new RegExp(`ALREADY DISPATCHED: A staging run for ${TAG} at ${current} is already in progress: .*runs\\/5 \\(in_progress, no conclusion\\)\\. Wait for it\\. No request from this host is recorded for that run\\.`));

    const failed = { ...dispatchable(current), releaseRuns: [listed(current, 6, { conclusion: "failure" })], runViews: { 6: { attempt: 1, jobs: [{ steps: [{ name: "Stage publish", conclusion: "skipped" }] }] } } };
    const refused = await cli(t, failed, { args: [TAG, current], cwd: work });
    assert.equal(refused.status, EXIT.alreadyDispatched);
    assert.match(refused.out, /ALREADY DISPATCHED: An earlier dispatch for pi-v0\.27\.0 at .* failed before its Stage publish step ran: .*runs\/6 .* Correct the cause, then re-run with --retry\./);

    const retried = await cli(t, { ...failed, releaseListing: [[listed(current, 6, { conclusion: "failure" })], [listed(current, 6, { conclusion: "failure" }), listed(current, 8)]] }, { args: [TAG, current, "--retry"], cwd: work });
    assert.equal(retried.status, EXIT.confirmed, retried.out);
    assert.match(retried.stdout, new RegExp(`CONFIRMED: ${RUN_URL(8)}`));
    assert.equal(dispatches(retried.calls).length, 1);
    assert.equal(dispatches(active.calls).length + dispatches(refused.calls).length, 0);
  });

  it("reports an unconfirmed dispatch, then refuses a blind repeat from the receipt and reports the run once listed", async (t) => {
    const { work, current } = await repository(t);
    const first = await cli(t, dispatchable(current), { args: [TAG, current, "--wait", "0"], cwd: work });
    assert.equal(first.status, EXIT.unconfirmed, first.out);
    assert.match(first.stdout, /UNCONFIRMED: Dispatch request sent for pi-v0\.27\.0 at [0-9a-f]{40}, but no run was identified within 0 seconds\./);
    assert.equal(dispatches(first.calls).length, 1);
    assert.equal(receiptAt(first.receipts, TAG, current).requests.at(-1)!.outcome, "unconfirmed");

    const second = await cli(t, dispatchable(current), { args: [TAG, current], cwd: work, receipts: first.receipts });
    assert.equal(second.status, EXIT.unresolvedRequest);
    assert.match(second.out, new RegExp(`UNRESOLVED: A dispatch for ${TAG} at ${current} was requested from this host at .* and is unresolved \\(recorded outcome: unconfirmed\\); no run for it is listed\\.`));
    assert.equal(dispatches(second.calls).length, 0, "a missing listing is not permission to dispatch again");

    const listedLater = await cli(t, { ...dispatchable(current), releaseRuns: [listed(current, 9)] }, { args: [TAG, current], cwd: work, receipts: first.receipts });
    assert.equal(listedLater.status, EXIT.alreadyDispatched);
    assert.match(listedLater.out, /ALREADY DISPATCHED: pi-v0\.27\.0 at .* was staged by .*runs\/9 \(completed, success\)\. That is an earlier event: the version is now awaiting approval, already public or rejected on npmjs\.com\. Check @curio-data\/pi-intelli-search@0\.27\.0 on npmjs\.com before doing anything else; this command sends nothing\. No request from this host is recorded for that run\./);
    assert.equal(dispatches(listedLater.calls).length, 0);
  });

  it("keeps one receipt history per repository: a linked worktree writes under the main checkout", async (t) => {
    const { work, linked, current } = await repository(t);
    const result = await cli(t, dispatchable(current), { args: [TAG, current, "--wait", "0"], cwd: linked, receipts: false });
    assert.equal(result.status, EXIT.unconfirmed, result.out);
    assert.ok(existsSync(join(work, "evidence", "release-dispatch", `${TAG}.${current}.json`)), "the receipt is under the main checkout's evidence");
    assert.ok(!existsSync(join(linked, "evidence")), "not under the linked worktree");
  });

  it("prints the verdict word of its exit code, so a reported run never reads as a refusal", async (t) => {
    const { work, current } = await repository(t);
    const result = await cli(t, { ...dispatchable(current), releaseRuns: [listed(current, 9)] }, { args: [TAG, current], cwd: work });
    assert.equal(result.status, EXIT.alreadyDispatched);
    assert.match(result.out, /^ALREADY DISPATCHED: /m);
    assert.doesNotMatch(result.out, /REFUSED/);
    assert.deepEqual(VERDICT, { 0: "CONFIRMED", 1: "REFUSED", 2: "UNCONFIRMED", 3: "ALREADY DISPATCHED", 4: "UNRESOLVED" });
  });

  it("declares no publishing, staging, release, push or tag command in its source", () => {
    for (const file of [CLI, join(ROOT, "scripts/lib/release-dispatch.mjs")]) {
      const text = readFileSync(file, "utf8");
      assert.doesNotMatch(text, /npm (publish|stage)|git push|gh release|npm trust|"release", "create"|"push", "origin"/, file);
    }
    assert.equal([...readFileSync(join(ROOT, "scripts/lib/release-dispatch.mjs"), "utf8").matchAll(/"workflow", "run"/g)].length, 1, "the library declares exactly one dispatch command shape");
    assert.equal([...readFileSync(CLI, "utf8").matchAll(/"workflow", "run"/g)].length, 0, "the CLI sends nothing itself");
  });
});
