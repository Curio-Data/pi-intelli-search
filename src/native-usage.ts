// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd

import type { Usage } from "@earendil-works/pi-ai";
import type { ModelConfig } from "./types.js";
import type { ModelUsage } from "./core/contracts.js";

/** The `Pi` 1.8.0 ExtensionAPI usage record, typed locally for older peers. */
export interface NativeUsageRecord {
  kind: "pi-intelli-search";
  provider: string;
  model: string;
  usage: Usage;
  note?: string;
}

export type NativeUsageRecorder = (record: NativeUsageRecord) => void;

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function completeUsage(usage: ModelUsage | undefined): usage is ModelUsage & Usage {
  return Boolean(
    usage &&
      finite(usage.input) &&
      finite(usage.output) &&
      finite(usage.cacheRead) &&
      finite(usage.cacheWrite) &&
      finite(usage.totalTokens) &&
      usage.cost &&
      finite(usage.cost.input) &&
      finite(usage.cost.output) &&
      finite(usage.cost.cacheRead) &&
      finite(usage.cost.cacheWrite) &&
      finite(usage.cost.total),
  );
}

/**
 * Record one successful internal model completion on `Pi` >= 1.8.0.
 *
 * ExtensionContext neither declares nor implements appendUsage in 1.8.0. Each
 * extension registration supplies its own recorder captured from ExtensionAPI,
 * so concurrent SDK sessions cannot charge one another. Older hosts and
 * incomplete usage objects are no-ops: missing objects are never converted to
 * zero. A complete host object can still contain zeroes for unreported fields.
 * Accounting is best-effort and cannot turn completed paid work into a failure.
 */
export function recordNativeUsage(
  recorder: NativeUsageRecorder | undefined,
  model: ModelConfig,
  usage: ModelUsage | undefined,
): void {
  if (!recorder || !completeUsage(usage)) return;
  const recordedUsage: Usage = { ...usage, cost: { ...usage.cost } };
  try {
    recorder({
      kind: "pi-intelli-search",
      provider: model.provider,
      model: model.model,
      usage: recordedUsage,
    });
  } catch {
    // Session replacement or an accounting failure must not discard the result.
  }
}
