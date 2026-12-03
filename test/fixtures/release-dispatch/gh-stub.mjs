// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd

// test/fixtures/release-dispatch/gh-stub.mjs
//
// A stand-in for the GitHub CLI used by test/release-dispatch.test.ts. It
// answers the commands the dispatch contract issues from a scenario file,
// records every invocation, enforces the contract's own rules (every call
// names one repository with --repo) and fails loudly on anything else. It
// never opens a network connection.
//
//   GH_STUB_SCENARIO  JSON file describing the simulated repository
//   GH_STUB_LOG       file receiving one JSON array of arguments per call
//
// Scenario fields:
//   REPOSITORY      "owner/name" every call must name with --repo
//                   (default Curio-Data/pi-intelli-search)
//   workflowId      id of release.yml; null makes the lookup fail with HTTP 404
//   workflowState   "active" (default) or another state
//   ciRuns          runs returned for `run list --workflow ci.yml`
//   releaseRuns     runs returned for `run list --workflow release.yml`
//   releaseListing  optional array of run arrays, one per successive
//                   `run list --workflow release.yml` call, replacing releaseRuns
//   runViews        run id -> view for `run view <id>`: attempt (default 1),
//                   jobs (latest attempt), attempts [{jobs}] for --attempt N
//   dispatchOutput  text printed by `workflow run`
//   dispatchError   when set, `workflow run` prints it and exits 1
//
// A run without an `event` field counts as a push run for ci.yml and a
// workflow_dispatch run for release.yml; set `event` to model another event.
// `--limit` is honoured like the real CLI's: at most that many runs are returned.
import { appendFileSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const scenario = JSON.parse(readFileSync(process.env.GH_STUB_SCENARIO, "utf8"));
const args = process.argv.slice(2);
appendFileSync(process.env.GH_STUB_LOG, `${JSON.stringify(args)}\n`);

const fail = (message) => {
  process.stderr.write(`gh-stub: ${message}: gh ${args.join(" ")}\n`);
  process.exitCode = 2;
};
const flag = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const emit = (value) => process.stdout.write(`${JSON.stringify(value)}\n`);
const pick = (object, fields) =>
  Object.fromEntries((fields ?? "").split(",").filter(Boolean).map((field) => [field, object?.[field]]));

// Every command the contract issues names its repository explicitly.
const repository = flag("--repo") ?? args[1]?.match(/^repos\/([^/]+)\/([^/]+)\/actions/)?.slice(1, 3).join("/");
if (args[0] !== "help" && repository !== (scenario.REPOSITORY ?? "Curio-Data/pi-intelli-search")) {
  fail(`expected --repo ${scenario.REPOSITORY ?? "Curio-Data/pi-intelli-search"}`);
} else if (args[0] === "api" && args[1] === `repos/${repository}/actions/workflows/release.yml`) {
  if (scenario.workflowId === null) {
    process.stderr.write(`gh: HTTP 404: Not Found (https://api.github.com/repos/${repository}/actions/workflows/release.yml)\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(`${JSON.stringify({ id: scenario.workflowId ?? 266566032, name: "Publish to npm", path: ".github/workflows/release.yml", state: scenario.workflowState ?? "active" })}\n`);
  }
} else if (args[0] === "run" && args[1] === "list") {
  const workflow = flag("--workflow");
  const event = flag("--event");
  const commit = flag("--commit");
  const limit = Number(flag("--limit") ?? 20);
  let runs = workflow === "release.yml" ? (scenario.releaseRuns ?? []) : (scenario.ciRuns ?? []);
  if (workflow === "release.yml" && scenario.releaseListing) {
    const index = Math.min(releaseLists() - 1, scenario.releaseListing.length - 1);
    runs = scenario.releaseListing[index];
  }
  const defaultEvent = workflow === "release.yml" ? "workflow_dispatch" : "push";
  runs = runs.filter((run) => (!event || (run.event ?? defaultEvent) === event) && (!commit || run.headSha === commit));
  // Like the real listing, every run carries its event.
  emit(runs.slice(0, limit).map((run) => pick({ ...run, event: run.event ?? defaultEvent }, flag("--json"))));
} else if (args[0] === "run" && args[1] === "view") {
  const id = args[2];
  const view = scenario.runViews?.[id];
  if (!view) {
    fail(`no view for run ${id}`);
  } else {
    const attemptIndex = args.indexOf("--attempt");
    const attempt = attemptIndex >= 0 ? Number(args[attemptIndex + 1]) : null;
    // A run with one attempt and no `attempts` array is its own attempt 1.
    const selected = attempt === null ? view : (view.attempts?.[attempt - 1] ?? (attempt === 1 ? view : undefined));
    if (selected === undefined) {
      fail(`run ${id} has no attempt ${attempt}`);
    } else {
      const full = { ...(attempt === null ? { ...view, attempt: view.attempt ?? 1 } : { ...view, ...selected, attempt }), event: view.event ?? "workflow_dispatch" };
      const jq = flag("--jq");
      if (jq === undefined) {
        emit(pick(full, flag("--json")));
      } else {
        const result = spawnSync("jq", ["-r", jq], { input: JSON.stringify(full), encoding: "utf8" });
        process.stdout.write(result.stdout);
        process.exitCode = result.status ?? 1;
      }
    }
  }
} else if (args[0] === "workflow" && args[1] === "run") {
  if (flag("--ref") === undefined || !args.some((arg) => arg.startsWith("-f"))) {
    fail("workflow run without --ref and inputs");
  } else if (scenario.dispatchError) {
    process.stderr.write(`${scenario.dispatchError}\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(scenario.dispatchOutput ?? "");
  }
} else {
  fail("unexpected command");
}

// Earlier `run list --workflow release.yml` calls in this log, including this one.
function releaseLists() {
  return readFileSync(process.env.GH_STUB_LOG, "utf8").trim().split("\n").filter(Boolean).filter((line) => {
    const prior = JSON.parse(line);
    return prior[0] === "run" && prior[1] === "list" && prior.includes("release.yml");
  }).length;
}
