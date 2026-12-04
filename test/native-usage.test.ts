// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ModelUsage } from "../src/core/contracts.js";
import {
  recordNativeUsage,
  type NativeUsageRecord,
} from "../src/native-usage.js";

const model = { provider: "openrouter", model: "minimax/minimax-m3" };
const completeUsage: ModelUsage & {
  imageOutput: number;
  cost: {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
    total: number;
    totalFromProvider: boolean;
  };
} = {
  input: 101,
  output: 23,
  cacheRead: 50,
  cacheWrite: 7,
  cacheWrite1h: 3,
  reasoning: 11,
  imageOutput: 2,
  totalTokens: 181,
  cost: {
    input: 0.001,
    output: 0.002,
    cacheRead: 0.0005,
    cacheWrite: 0.0007,
    total: 0.0042,
    totalFromProvider: true,
  },
};

describe("native usage recording", () => {
  it("records complete usage once with optional provider fields and defensive copies", () => {
    const records: NativeUsageRecord[] = [];
    const recorder = (record: NativeUsageRecord) => records.push(record);

    recordNativeUsage(recorder, model, completeUsage);

    assert.equal(records.length, 1);
    assert.deepEqual(records[0], {
      kind: "pi-intelli-search",
      provider: model.provider,
      model: model.model,
      usage: completeUsage,
    });
    assert.notStrictEqual(records[0].usage, completeUsage);
    assert.notStrictEqual(records[0].usage.cost, completeUsage.cost);
  });

  it("does not invent a complete record from missing, partial or non-finite usage", () => {
    const records: NativeUsageRecord[] = [];
    const recorder = (record: NativeUsageRecord) => records.push(record);
    const incomplete: Array<ModelUsage | undefined> = [
      undefined,
      {},
      { ...completeUsage, totalTokens: undefined },
      { ...completeUsage, output: Number.NaN },
      { ...completeUsage, cost: undefined },
      {
        ...completeUsage,
        cost: { ...completeUsage.cost!, total: undefined },
      } as unknown as ModelUsage,
    ];

    for (const usage of incomplete) recordNativeUsage(recorder, model, usage);

    assert.deepEqual(records, []);
    assert.doesNotThrow(() => recordNativeUsage(recorder, model, completeUsage));
  });

  it("contains recorder failures and disables recording when the host has no recorder", () => {
    let calls = 0;
    const recorder = () => {
      calls += 1;
      throw new Error("stale extension runtime");
    };
    assert.doesNotThrow(() => recordNativeUsage(recorder, model, completeUsage));
    assert.equal(calls, 1);

    assert.doesNotThrow(() => recordNativeUsage(undefined, model, completeUsage));
    assert.equal(calls, 1);
  });
});
