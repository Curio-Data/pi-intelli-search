#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd

// scripts/dispatch-release.mjs
//
// Start the GitHub-hosted staging workflow for one approved package tag from
// the maintainer's host. The decision logic lives in
// scripts/lib/release-dispatch.mjs; this file only binds Git, the GitHub CLI
// and npm to it and prints the verdict.
//
// Staging is not publication: the hosted runner builds, tests and stages the
// package, and the owner still approves it on npmjs.com with two-factor
// authentication. This command never publishes, stages, approves, creates a
// GitHub Release, pushes or writes a tag. GitHub Releases and their approved
// notes are separate from staging.
//
// Run it from a checkout whose HEAD is the approved commit. The repository
// for every GitHub query and for the request is taken from that checkout's
// origin. Receipts live under the main checkout's evidence/release-dispatch,
// whichever linked worktree runs the command, so one host keeps one history.

import { execFile } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import { EXIT, Rejection, VERDICT, dispatchRelease } from "./lib/release-dispatch.mjs";

const PUBLIC_REGISTRY = "https://registry.npmjs.org";
const LOOKUP_TIMEOUT_MS = 60_000;
const REQUEST_TIMEOUT_MS = 120_000;
const USAGE = `Usage: node scripts/dispatch-release.mjs <tag> <approved-commit> [options]

Run from a checkout whose HEAD is the approved commit. Start the staging
workflow (release.yml) on GitHub for one approved package tag, after verifying
the tag, the approved commit and exact-commit CI. The staged package still
needs the owner's approval on npmjs.com. Nothing is published here.

  <tag>               pi-vX.Y.Z, mcp-vX.Y.Z or dsh-vX.Y.Z
  <approved-commit>   the full SHA the approval names; the tag and HEAD must point at it
  --check             run every check and report eligibility; sends no request, but
                      does read GitHub and fetch origin main and the CI branch
  --retry             allow a new request after an earlier one failed before staging,
                      or is recorded on this host but not listed
  --wait <seconds>    time to wait for the new run to be identified (default 120)
  --poll <seconds>    seconds between lookups (default 5)
  --receipt-dir <dir> request receipts (default evidence/release-dispatch of the main checkout)
  --help              this text

Exit codes: 0 run confirmed (or eligible with --check); 1 rejected, no request sent
(or GitHub refused the request); 2 request sent, run unconfirmed; 3 a run or an
unresolved staging state already exists for this tag and commit, nothing sent;
4 an earlier request from this host is not resolved, nothing sent without --retry.`;

function parseArgs(argv) {
  const options = { positional: [], check: false, retry: false, wait: 120, poll: 5, receiptDir: null };
  const numeric = (value, name, minimum) => {
    const seconds = Number(value);
    if (!Number.isFinite(seconds) || seconds < minimum) {
      throw new Rejection(EXIT.rejected, `${name} must be a number of seconds of at least ${minimum}, not '${value}'.`);
    }
    return seconds;
  };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    const value = () => {
      const next = argv[++index];
      // An option token is never a value: swallowing one would turn, for
      // example, `--receipt-dir --check` into a dispatch with a odd receipt path.
      if (next === undefined || next.startsWith("-")) throw new Rejection(EXIT.rejected, `${arg} needs a value; '${next ?? "end of arguments"}' is not one.`);
      return next;
    };
    if (arg === "--check") options.check = true;
    else if (arg === "--retry") options.retry = true;
    else if (arg === "--wait") options.wait = numeric(value(), "--wait", 0);
    else if (arg === "--poll") options.poll = numeric(value(), "--poll", 1);
    else if (arg === "--receipt-dir") options.receiptDir = resolve(value());
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg.startsWith("-")) throw new Rejection(EXIT.rejected, `Unknown option '${arg}'.`);
    else options.positional.push(arg);
  }
  return options;
}

function describeFailure(command, args, error) {
  const stderr = String(error.stderr ?? "").trim();
  const stdout = String(error.stdout ?? "").trim();
  const detail = error.killed || error.signal ? `no answer within ${Math.round((error.timeout ?? 0) / 1000)} seconds` : stderr || stdout || error.message;
  return `${command} ${args.join(" ")} failed: ${detail}`;
}

function realDeps(receiptDir) {
  const cwd = process.cwd();
  const execute = (command, args, timeout) =>
    promisify(execFile)(command, args, { cwd, timeout, maxBuffer: 32 * 1024 * 1024 }).catch((error) => {
      throw new Error(describeFailure(command, args, error));
    });
  const receiptPath = (tag, commit) => join(receiptDir, `${tag}.${commit}.json`);
  const registry = `--${"@curio-data"}:registry=${PUBLIC_REGISTRY}`;
  return {
    git: async (args) => (await execute("git", args, LOOKUP_TIMEOUT_MS)).stdout,
    // gh prints the created run's URL and notices on either stream.
    gh: async (args) => {
      const { stdout, stderr } = await execute("gh", args, args[0] === "workflow" ? REQUEST_TIMEOUT_MS : LOOKUP_TIMEOUT_MS);
      return `${stdout}\n${stderr}`;
    },
    ghJson: async (args) => JSON.parse((await execute("gh", args, LOOKUP_TIMEOUT_MS)).stdout),
    // The public registry explicitly, whatever npm's files or environment map
    // the scope to. Only npm's E404 means "not public"; any other failure is a
    // failed check.
    npmView: async (spec) => {
      try {
        return (await execute("npm", ["--userconfig=/dev/null", `--registry=${PUBLIC_REGISTRY}`, registry, "view", spec, "version"], LOOKUP_TIMEOUT_MS)).stdout.trim() || null;
      } catch (error) {
        if (/E404/.test(error.message)) return null;
        throw error;
      }
    },
    readReceipt: async (tag, commit) => {
      const path = receiptPath(tag, commit);
      let text;
      try {
        text = await readFile(path, "utf8");
      } catch (error) {
        if (error.code === "ENOENT") return null;
        throw new Error(`The receipt ${path} could not be read: ${error.message}`);
      }
      try {
        return { ...JSON.parse(text), path };
      } catch {
        // Unparseable: the library treats it as an earlier request of unknown outcome.
        return { schemaVersion: 0, tag, commit, path };
      }
    },
    writeReceipt: async (tag, commit, record) => {
      const path = receiptPath(tag, commit);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, `${JSON.stringify(record, null, 2)}\n`);
    },
    now: () => new Date().toISOString(),
    clock: () => Date.now(),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  };
}

/** The main checkout of the repository containing cwd, even when cwd is a linked worktree. */
async function mainCheckout() {
  const { stdout } = await promisify(execFile)("git", ["rev-parse", "--git-common-dir"], { cwd: process.cwd() });
  const common = stdout.trim();
  return resolve(process.cwd(), common, "..");
}

function printFacts(facts) {
  if (!facts.tag) return [];
  const lines = [
    `tag: ${facts.tag} -> ${facts.name} (${facts.directory}), version ${facts.version}`,
    `approved commit: ${facts.commit}`,
  ];
  if (facts.repository) lines.push(`repository: ${facts.repository}`);
  if (facts.prior) {
    lines.push(`earlier dispatch runs for this tag and commit: ${facts.prior.state}${facts.prior.runs.length ? ` (${facts.prior.runs.map((run) => run.url).join(", ")})` : ""}`);
  }
  if (facts.receipt) lines.push(`earlier requests from this host: ${facts.receipt.requests.map((request) => `${request.requestedAt} ${request.outcome}${request.runId ? ` (run ${request.runId})` : ""}`).join("; ")} (${facts.receipt.path})`);
  if (facts.head !== undefined) lines.push(`checked-out commit: ${facts.head}`);
  if (facts.manifestPackage) lines.push(`manifest at the commit: ${facts.manifestPackage.name}@${facts.manifestPackage.version}`);
  if (facts.ci) lines.push(`exact-commit CI: ${facts.ci.url} on ${facts.ci.headBranch}`);
  if (facts.mcpVersion !== undefined) lines.push(`MCP manifest at the commit: ${facts.mcpVersion}`);
  if (facts.publishedMcp !== undefined) lines.push(`public MCP pin: ${facts.publishedMcp ?? "not on the public registry"}`);
  if (facts.published !== undefined) lines.push(`package on the public registry: ${facts.published ?? "not public"}`);
  return lines;
}

function receiptLine(facts) {
  const recorded = new Set((facts.receipt?.requests ?? []).map((request) => request.runId).filter(Boolean));
  const ids = facts.prior.runs.map((run) => String(run.databaseId));
  if (ids.length === 0) return "";
  return recorded.size === 0 || !ids.some((id) => recorded.has(id))
    ? "No request from this host is recorded for that run."
    : "This host's receipt records that run.";
}

async function main() {
  let tag;
  let approvedCommit;
  try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
      console.log(USAGE);
      return EXIT.confirmed;
    }
    [tag, approvedCommit] = options.positional;
    if (!tag || !approvedCommit || options.positional.length > 2) {
      console.error(USAGE);
      return EXIT.rejected;
    }
    const receiptDir = options.receiptDir ?? join(await mainCheckout(), "evidence", "release-dispatch");
    const deps = realDeps(receiptDir);
    console.log(`Staging dispatch for ${tag} at ${approvedCommit}${options.check ? " (check only)" : ""}`);
    const result = await dispatchRelease(
      { tag, approvedCommit, check: options.check, retry: options.retry, waitMs: options.wait * 1000, pollMs: options.poll * 1000 },
      deps,
    );
    for (const line of printFacts(result.assessment)) console.log(`  ${line}`);
    for (const warning of result.warnings ?? []) console.error(`WARNING: ${warning}`);
    if (result.outcome === "eligible") {
      console.log(`ELIGIBLE: every check passed for ${tag} at ${result.assessment.commit}. Nothing was sent; re-run without --check to dispatch.`);
    } else if (result.outcome === "unconfirmed") {
      console.log(`UNCONFIRMED: ${result.message}`);
    } else {
      console.log(`CONFIRMED: ${result.url}`);
      console.log(`The staging run for ${tag} is listed above. The owner approves the staged package on npmjs.com with two-factor authentication.`);
    }
    return result.code;
  } catch (error) {
    // A verification command that fails outright stops the assessment before
    // any request is sent; lookups after a request are guarded in the library.
    if (!(error instanceof Rejection)) {
      console.error(`REFUSED: a verification command failed, so no request was sent: ${error.message}`);
      return EXIT.rejected;
    }
    for (const line of printFacts(error.facts)) console.error(`  ${line}`);
    for (const warning of error.facts.warnings ?? []) console.error(`WARNING: ${warning}`);
    const note = error.code === EXIT.alreadyDispatched ? ` ${receiptLine(error.facts)}` : "";
    console.error(`${VERDICT[error.code]}: ${error.message}${note}`);
    return error.code;
  }
}

process.exitCode = await main();
