// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd
import { it } from "node:test";
import assert from "node:assert/strict";
import { retryAfterHeaderMs } from "../src/retry-after.js";

it("normalises native Retry-After headers into non-negative millisecond hints", () => {
  const now = Date.UTC(1994, 10, 6, 8, 49, 35, 100);
  for (const header of ["Sun, 06 Nov 1994 08:49:37 GMT", "Sunday, 06-Nov-94 08:49:37 GMT", "Sun Nov  6 08:49:37 1994"]) {
    assert.equal(retryAfterHeaderMs(header, now), 1900, header);
  }
  assert.equal(retryAfterHeaderMs("Sun, 06 Nov 1994 08:49:34 GMT", now), 0);
  assert.equal(retryAfterHeaderMs(" 1.5 ", now), 1500);
  assert.equal(retryAfterHeaderMs("0", now), 0);
  assert.equal(retryAfterHeaderMs("Tue, 31 Nov 2026 12:00:12 GMT", Date.UTC(2026, 11, 1, 12)), undefined);
  assert.equal(retryAfterHeaderMs("Sunday, 06-Nov-50 08:49:37 GMT", Date.UTC(2026, 0, 1)),
    Date.UTC(2050, 10, 6, 8, 49, 37) - Date.UTC(2026, 0, 1));
  for (const invalid of [undefined, "", "  ", "-1", "soon", "12 cats", "Sat, 01 Jan 10000 00:00:00 GMT", "9".repeat(320)]) {
    assert.equal(retryAfterHeaderMs(invalid, now), undefined, invalid);
  }
});
