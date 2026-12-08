// src/settings.ts — Load settings from pi settings files (with in-memory cache)
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { CONFIG_DIR_NAME } from "@earendil-works/pi-coding-agent";
import type { ModelConfig, ResearchSettings } from "./types.js";
import { getAgentDir } from "./agent-dir.js";
import { TUNING_RANGES, tuningDefaults } from "./core/defaults.js";

export interface SettingsContext {
  cwd: string;
  projectTrusted: boolean;
}

const DEFAULT_SETTINGS: ResearchSettings = {
  searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  ...tuningDefaults(),
  // 0.14.0 moved extract/collate from MiniMax M2.7 to MiniMax M3: same
  // per-token price, 1M context, and measurably better epistemics in
  // collation (states ranking methodology, flags low-evidence entries,
  // surfaces pre-Svelte-5-style compatibility warnings).
  extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
  collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
};

/**
 * Default model configs that changed between versions.
 * When a user upgrades and their model config matches a previous
 * version's default, we swap it to the current default.
 *
 * Each entry records the defaults that were ACTIVE for that version.
 * The version key is the release that INTRODUCED those defaults.
 *
 * Example: 0.7.0 used minimax/MiniMax-M2.7. 0.8.0 switched to
 * openrouter/minimax/minimax-m2.7. A user upgrading from 0.7.0
 * whose extractModel still says minimax/MiniMax-M2.7 gets migrated
 * to the 0.8.0 default.
 */
const DEFAULT_HISTORY: Record<
  string,
  {
    extractModel?: ModelConfig;
    collateModel?: ModelConfig;
    searchModel?: ModelConfig;
  }
> = {
  // Every entry MUST include every model role, even when unchanged from
  // prior versions. Migration skips roles missing from either old or new
  // defaults, so a gap in one entry silently strands upgrades that route
  // through it.
  "0.7.0": {
    // Defaults active in 0.7.0: pre-OpenRouter-consolidation
    extractModel: { provider: "minimax", model: "MiniMax-M2.7" },
    collateModel: { provider: "minimax", model: "MiniMax-M2.7" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.8.0": {
    // Defaults active in 0.8.0: OpenRouter for all stages
    extractModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
    // maxUrls is now a hard cap (was a default pre-0.8.0).
    // defaultUrls is the new agent fallback.
    //
    // 0.13.0 raised both live defaults (8/16 to 10/20): annotation
    // harvesting fills the URL list with every cited source, so the old
    // defaults under-delivered pages the pipeline can now use.
  },
  "0.10.0": {
    // Defaults unchanged from 0.8.0. No model changes.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.12.0": {
    // Defaults unchanged from 0.10.0. Retained so migrations from older
    // releases continue to compare against an explicit current-version entry.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.12.1": {
    // Defaults unchanged from 0.12.0. Internal refactor release; no model
    // changes. Retained so migrations from older releases compare against
    // an explicit current-version entry.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.12.2": {
    // Defaults unchanged from 0.12.1. Maintenance release; no model
    // changes. Retained so migrations from older releases compare against
    // an explicit current-version entry.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.12.3": {
    // Defaults unchanged from 0.12.2. Maintenance release; no model
    // changes. Retained so migrations from older releases compare against
    // an explicit current-version entry.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.12.4": {
    // Defaults unchanged from 0.12.3. Bugfix release; no model
    // changes. Retained so migrations from older releases compare against
    // an explicit current-version entry.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.12.5": {
    // Defaults unchanged from 0.12.4. Internal transport migration
    // (pi-ai compat -> provider.streamSimple); no model changes.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.12.6": {
    // Defaults unchanged from 0.12.5. Maintenance release (Pi 0.84.4
    // re-verification); no model changes. Retained so migrations from
    // older releases compare against an explicit current-version entry.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.13.0": {
    // Model defaults unchanged from 0.12.6 (searchModel stays on sonar;
    // the post-sunset alternatives are opt-in). Non-model defaults did
    // change this release (defaultUrls 8 -> 10, maxUrls 16 -> 20) but are
    // not part of match-based model migration: unpinned users pick up the
    // new values automatically, pinned users keep theirs.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m2.7" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.14.0": {
    // Extract/collate default moved from MiniMax M2.7 to MiniMax M3.
    // Same per-token pricing on OpenRouter ($0.30/M in, $1.20/M out);
    // M3 brings a 1M context and stronger collation epistemics (stated
    // ranking methodology, caveated popularity claims, compatibility
    // warnings) at the cost of ≈2× the extraction output tokens
    // (2.7K vs 4.7K to 5.3K chars per page; see docs/BENCHMARKS.md).
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.14.1": {
    // Defaults unchanged from 0.14.0. Diagnostics-only release (TUI-safe
    // fetch/retry output); no model changes. 0.14.1 was never tagged or
    // published: it folded into 0.15.0, so this entry exists only so
    // upgrades from a build that reported 0.14.1 still migrate.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.15.0": {
    // Defaults unchanged from 0.14.1. First release under the two-package
    // versioning scheme (shared minor = core generation); no model changes.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.16.0": {
    // Provenance correction in the shared engine; model defaults unchanged.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.17.0": {
    // Pi 0.86 floor + annotation dual-channel; model defaults unchanged.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.18.0": {
    // Pi 1.2.0 compatibility verification + shared maxUrls schema
    // metadata (minor bump of both packages under the two-package
    // scheme); model defaults unchanged.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.19.0": {
    // Shared retry classifier aligned with Pi 1.3.0 (minor bump of both
    // packages under the two-package scheme); model defaults unchanged.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.20.0": {
    // Extract-budget resilience (minor bump of both packages under the
    // two-package scheme); model defaults unchanged. Non-model defaults
    // changed this release (extractionMaxTokens 3,000 -> 8,000,
    // llmTimeoutMs 90s -> 120s) but tuning keys are not part of match-based
    // migration: unpinned users pick up the new values automatically, pinned
    // users keep theirs (documented in the README Settings Reference).
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.21.0": {
    // Retry-classifier alignment with the audited Pi 1.5.0 host plus the
    // generated native changelog (minor bump of both packages under the
    // two-package scheme); model defaults unchanged.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.22.0": {
    // Research-failure corrective actions (minor bump of both packages under
    // the two-package scheme); model defaults unchanged. collationMaxTokens
    // rises 4,000 -> 8,000; tuning keys are not part of match-based migration.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.23.0": {
    // Post-0.22.0 provenance, failure-report and cache-recovery corrections
    // plus pi-ai 1.5.2 retry alignment (minor bump of both packages); model
    // defaults unchanged.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.24.0": {
    // Batch research (minor bump of both packages); model defaults unchanged.
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.25.0": {
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.26.0": {
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
  "0.27.0": {
    extractModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    collateModel: { provider: "openrouter", model: "minimax/minimax-m3" },
    searchModel: { provider: "openrouter", model: "perplexity/sonar" },
  },
};

/** In-memory settings cache, isolated by the configuration source context. */
const cachedSettings = new Map<string, ResearchSettings>();

function cacheKey(context: SettingsContext): string {
  return [getAgentDir(), CONFIG_DIR_NAME, context.cwd, context.projectTrusted].join("\0");
}

/**
 * Migration context set by index.ts on session_start when a version
 * change is detected. loadSettings() applies this migration in-memory
 * so tools always get the migrated defaults. Cleared after consumption.
 */
let pendingMigration: { previousVersion: string; currentVersion: string } | null = null;

/** Called by index.ts on session_start to invalidate stale settings. */
export function invalidateSettingsCache(): void {
  cachedSettings.clear();
}

/**
 * Set the migration context for the current session.
 * Called by index.ts when a version upgrade is detected.
 * loadSettings() applies the migration to in-memory settings.
 */
export function setMigrationContext(previousVersion: string, currentVersion: string): void {
  pendingMigration = { previousVersion, currentVersion };
}

/**
 * Clear the migration context. Used in tests to reset state
 * between scenarios.
 */
export function clearMigrationContext(): void {
  pendingMigration = null;
}

/**
 * Migrate user settings when upgrading from a previous version.
 *
 * For each model role (search, extract, collate), compares the user's
 * current setting against the previous version's default. If they match
 * exactly, the user never customized that role: auto-migrate to the
 * current default. If they differ, the user customized: leave alone.
 *
 * Migration is in-memory only: it does NOT write to settings.json.
 * Users are notified of changes and can make them permanent.
 *
 * @param previousVersion The version the user is upgrading FROM
 * @param currentVersion  The version the user is upgrading TO
 * @param userSettings    The user's current ResearchSettings
 * @returns Migration changes (human-readable) and migrated settings
 */
export function migrateDefaults(
  previousVersion: string,
  currentVersion: string,
  userSettings: ResearchSettings,
): { changes: string[]; settings: ResearchSettings } {
  const changes: string[] = [];
  const settings = { ...userSettings };

  const oldDefaults = DEFAULT_HISTORY[previousVersion];
  const newDefaults = DEFAULT_HISTORY[currentVersion];

  if (!oldDefaults || !newDefaults) return { changes, settings };

  const roles: Array<{
    key: "searchModel" | "extractModel" | "collateModel";
    label: string;
  }> = [
    { key: "extractModel", label: "extract" },
    { key: "collateModel", label: "collate" },
    { key: "searchModel", label: "search" },
  ];

  for (const { key, label } of roles) {
    const oldDefault = oldDefaults[key];
    const newDefault = newDefaults[key];
    if (!oldDefault || !newDefault) continue;

    // Only migrate if the defaults actually changed between versions
    if (oldDefault.provider === newDefault.provider && oldDefault.model === newDefault.model)
      continue;

    const userSetting = settings[key];
    if (userSetting.provider === oldDefault.provider && userSetting.model === oldDefault.model) {
      // User was using the old default: migrate to new default
      (settings as Record<string, unknown>)[key] = { ...newDefault };
      changes.push(
        `${label}: ${oldDefault.provider}/${oldDefault.model} → ${newDefault.provider}/${newDefault.model}`,
      );
    }
  }

  // Notify users upgrading to 0.8.0+ that maxUrls changed from a
  // default-fallback to a hard cap. Only fire for users who actually
  // set a maxUrls value (custom or old default); users on the new
  // default (16) don't need the warning.
  if (isUpgradeAcross(previousVersion, currentVersion, "0.8.0") && userSettings.maxUrls !== DEFAULT_SETTINGS.maxUrls) {
    changes.push(
      `maxUrls is now a hard cap (was the default before 0.8.0). ` +
        `Your current maxUrls=${userSettings.maxUrls} will clamp all ` +
        `intelli_research calls. The new agent fallback is defaultUrls (see the Settings Reference).`,
    );
  }

  return { changes, settings };
}

/** True when upgrading FROM a version < boundary TO a version >= boundary. */
function isUpgradeAcross(from: string, to: string, boundary: string): boolean {
  const vFrom = from.split(".").map(Number);
  const vTo = to.split(".").map(Number);
  const vBoundary = boundary.split(".").map(Number);
  return compareVersions(vFrom, vBoundary) < 0 && compareVersions(vTo, vBoundary) >= 0;
}

function compareVersions(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/**
 * Keys accepted inside the nested `pi-intelli-search` settings namespace.
 * Every key must appear here exactly once; the parametric round-trip test
 * asserts each one independently.
 */
const NESTED_KEYS = [
  "searchModel",
  "extractModel",
  "collateModel",
  "searchWebSearch",
  "defaultUrls",
  "maxUrls",
  "cacheDir",
  "extractMaxChars",
  "fetchTimeoutMs",
  "fetchConcurrency",
  "extractionConcurrency",
  "extractionMaxTokens",
  "collationMaxTokens",
  "outputBudgetRetries",
  "collationInputBudgetTokens",
  "collationSourceMaxTokens",
  "browserFingerprint",
  "disableLlmsFullDiscovery",
  "disableTelemetry",
  "llmTimeoutMs",
  "llmRetryAttempts",
  "retryBaseDelayMs",
  "retryMaxDelayMs",
  "searchRetryAttempts",
  "minRequestIntervalMs",
  "maxBatchEntries",
  "batchConcurrency",
  "batchExtractionConcurrency",
] as const;

/**
 * Flat `intelli*` keys (deprecated) to settings keys. Applied only when the
 * nested namespace did not already set the same key, so nested always wins.
 * intelliMaxUrls maps to maxUrls (the cap), matching what users always
 * assumed it did.
 */
const FLAT_KEY_MAP: Record<string, keyof ResearchSettings> = {
  intelliSearchModel: "searchModel",
  intelliExtractModel: "extractModel",
  intelliCollateModel: "collateModel",
  intelliMaxUrls: "maxUrls",
  intelliCacheDir: "cacheDir",
  intelliExtractMaxChars: "extractMaxChars",
  intelliFetchTimeoutMs: "fetchTimeoutMs",
  intelliFetchConcurrency: "fetchConcurrency",
  intelliExtractionMaxTokens: "extractionMaxTokens",
  intelliCollationMaxTokens: "collationMaxTokens",
  intelliOutputBudgetRetries: "outputBudgetRetries",
  intelliCollationInputBudgetTokens: "collationInputBudgetTokens",
  intelliCollationSourceMaxTokens: "collationSourceMaxTokens",
  intelliBrowserFingerprint: "browserFingerprint",
  intelliDisableLlmsFullDiscovery: "disableLlmsFullDiscovery",
  intelliDisableTelemetry: "disableTelemetry",
  intelliLlmTimeoutMs: "llmTimeoutMs",
  intelliLlmRetryAttempts: "llmRetryAttempts",
  intelliRetryBaseDelayMs: "retryBaseDelayMs",
  intelliRetryMaxDelayMs: "retryMaxDelayMs",
  intelliSearchRetryAttempts: "searchRetryAttempts",
  intelliMinRequestIntervalMs: "minRequestIntervalMs",
};

/**
 * A settings value counts as present when it is non-null and, for strings,
 * non-empty. This reproduces the pre-table semantics exactly: truthiness for
 * model objects and strings, `!= null` for numbers and booleans.
 */
function isPresent(value: unknown): boolean {
  return value != null && !(typeof value === "string" && value.length === 0);
}

/**
 * Integer tuning keys the native loader validates before use, with the range
 * the standalone schema also enforces. The table lives in the shared core, so
 * the two adapters cannot drift; a value outside its range, or one that is not
 * an integer, is dropped so the default applies, and reported once per load: a
 * typo must not silently break a paid run, and the loader cannot throw without
 * taking the session down.
 */

/** Warnings produced by the most recent load, drained by the session start. */
let pendingSettingsWarnings: string[] = [];

/**
 * Take the warnings from the last settings load, clearing them. The native
 * session start surfaces each one through the host's notification channel;
 * the loader itself never writes to the console, which would bypass the TUI
 * renderer.
 */
export function takeSettingsWarnings(): string[] {
  const warnings = pendingSettingsWarnings;
  pendingSettingsWarnings = [];
  return warnings;
}

/** Drop out-of-range tuning overrides and record why, once per distinct value. */
function validateTuning(overrides: Partial<ResearchSettings>): Partial<ResearchSettings> {
  for (const [key, [min, max]] of Object.entries(TUNING_RANGES)) {
    const value = (overrides as Record<string, unknown>)[key];
    if (value === undefined) continue;
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max)
      continue;
    delete (overrides as Record<string, unknown>)[key];
    const message =
      `[pi-intelli-search] Ignoring settings.json ${key}=${JSON.stringify(value)}: ` +
      `expected an integer from ${min} to ${max}. Valid settings from other files still apply; otherwise the built-in default applies.`;
    if (!pendingSettingsWarnings.includes(message)) pendingSettingsWarnings.push(message);
  }
  return overrides;
}

/**
 * Read a settings.json file and extract overrides, supporting both
 * the nested `pi-intelli-search` namespace (preferred) and flat
 * `intelli*`-prefixed keys (deprecated, fallback).
 */
function extractOverrides(parsed: Record<string, unknown>): Partial<ResearchSettings> {
  const overrides: Partial<ResearchSettings> = {};

  // Top-level Pi global setting (mirrors `httpProxy` in Pi's settings.json).
  // Not namespaced: the page-fetching layer (wreq-js) bypasses Pi's managed
  // HTTP clients, so we honor the same setting here for proxy support.
  if (typeof parsed.httpProxy === "string" && parsed.httpProxy.length > 0) {
    overrides.httpProxy = parsed.httpProxy;
  }

  // Nested namespace (preferred)
  const ns = parsed["pi-intelli-search"] as Record<string, unknown> | undefined;
  if (ns) {
    for (const key of NESTED_KEYS) {
      const value = ns[key];
      if (isPresent(value)) {
        (overrides as Record<string, unknown>)[key] = value;
      }
    }
  }

  // Flat intelli* keys (deprecated fallback: nested namespace wins when both present).
  for (const [flatKey, key] of Object.entries(FLAT_KEY_MAP)) {
    const value = parsed[flatKey];
    if (isPresent(value) && (overrides as Record<string, unknown>)[key] == null) {
      (overrides as Record<string, unknown>)[key] = value;
    }
  }

  // intelliDefaultUrls has no flat fallback by design: the key did not
  // exist in 0.7.0 (which is the only version that produced flat keys),
  // so there are no legacy flat-key settings to migrate. A user who
  // manually adds intelliDefaultUrls in 0.8.0+ without disabling the
  // deprecation notice is working against the tooling.

  return validateTuning(overrides);
}

/**
 * Check whether any settings file contains flat intelli*-prefixed keys.
 * Used to decide whether to show a deprecation notice on upgrade.
 */
export async function hasFlatKeys(context: SettingsContext): Promise<boolean> {
  const dirs = [getAgentDir()];
  if (context.projectTrusted) dirs.push(join(context.cwd, CONFIG_DIR_NAME));
  for (const dir of dirs) {
    try {
      const raw = await readFile(join(dir, "settings.json"), "utf-8");
      const parsed = JSON.parse(raw);
      // Check for any intelli-prefixed key
      for (const key of Object.keys(parsed)) {
        if (key.startsWith("intelli")) return true;
      }
    } catch {
      // File doesn't exist or is invalid: skip
    }
  }
  return false;
}

export async function loadSettings(context: SettingsContext): Promise<ResearchSettings> {
  const key = cacheKey(context);
  const cached = cachedSettings.get(key);
  if (cached) return cached;

  const overrides: Partial<ResearchSettings> = {};

  // Global settings always apply. Project settings apply only after `Pi`
  // has approved the project and its local configuration resources.
  const dirs = [getAgentDir()];
  if (context.projectTrusted) dirs.push(join(context.cwd, CONFIG_DIR_NAME));
  for (const dir of dirs) {
    try {
      const raw = await readFile(join(dir, "settings.json"), "utf-8");
      const parsed = JSON.parse(raw);
      const dirOverrides = extractOverrides(parsed);
      Object.assign(overrides, dirOverrides);
    } catch {
      // File doesn't exist or is invalid: skip
    }
  }

  // Note: overrides use shallow Object.assign. Today every key in
  // ResearchSettings is either a scalar or a complete ModelConfig
  // object, so partial nested overrides don't arise. A future field
  // that is a non-trivial nested object would need deep merging.
  let settings = { ...DEFAULT_SETTINGS, ...overrides };

  // Apply default migration in-memory when upgrading between versions.
  // If the user's model config matches a previous version's default,
  // swap it to the current default. Migration is in-memory only;
  // users must update settings.json to make it permanent.
  if (pendingMigration) {
    const { settings: migrated } = migrateDefaults(
      pendingMigration.previousVersion,
      pendingMigration.currentVersion,
      settings,
    );
    settings = migrated;
    pendingMigration = null;
  }

  cachedSettings.set(key, settings);
  return settings;
}

export function resolveModelConfig(
  settings: ResearchSettings,
  role: "search" | "extract" | "collate",
): ModelConfig {
  switch (role) {
    case "search":
      return settings.searchModel;
    case "extract":
      return settings.extractModel;
    case "collate":
      return settings.collateModel;
  }
}
