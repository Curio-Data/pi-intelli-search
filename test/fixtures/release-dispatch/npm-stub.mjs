// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd

// test/fixtures/release-dispatch/npm-stub.mjs
//
// A stand-in for npm used by test/release-dispatch.test.ts. `npm view <spec>
// version` answers only when the command names the public registry for the
// scope explicitly, as the dispatch contract requires, so ambient npm
// configuration cannot redirect the check. NPM_STUB_VERSION is printed when
// it matches the spec; otherwise npm's E404 text is printed, as the real
// client does for a version that is not public. Any other command fails
// loudly. It never opens a network connection.
import { appendFileSync } from "node:fs";

const args = process.argv.slice(2);
appendFileSync(process.env.GH_STUB_LOG, `${JSON.stringify(["npm", ...args])}\n`);

const REGISTRY = "https://registry.npmjs.org";
const explicit = args.includes(`--registry=${REGISTRY}`) && args.includes(`--@curio-data:registry=${REGISTRY}`) && args.includes("--userconfig=/dev/null");
const published = process.env.NPM_STUB_VERSION;

if (!explicit) {
  process.stderr.write(`npm-stub: the public registry must be named explicitly: npm ${args.join(" ")}\n`);
  process.exitCode = 2;
} else if (args[3] === "view" && args[4] && args[5] === "version" && published && args[4].endsWith(`@${published}`)) {
  process.stdout.write(`${published}\n`);
} else if (args[3] === "view") {
  process.stderr.write(`npm error code E404\nnpm error 404 Not Found - GET ${REGISTRY}/@curio-data%2f${args[4].split("@")[1].replace("/", "%2f")} - Not found\n`);
  process.exitCode = 1;
} else {
  process.stderr.write(`npm-stub: unexpected command: npm ${args.join(" ")}\n`);
  process.exitCode = 2;
}
