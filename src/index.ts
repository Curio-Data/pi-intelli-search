// src/index.ts — Extension entry point — registers all tools, custom models,
// provider-response monitoring, and working-indicator tracking.
//
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd
// SPDX-License-Identifier: Apache-2.0
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { intelliSearchTool } from "./tools/intelli-search.js";
import { intelliExtractTool } from "./tools/intelli-extract.js";
import { intelliCollateTool } from "./tools/intelli-collate.js";
import { intelliResearchTool } from "./tools/intelli-research.js";
import { ensureCustomModels as defaultEnsureCustomModels } from "./providers.js";
import {
  invalidateSettingsCache,
  hasFlatKeys,
  migrateDefaults,
  loadSettings,
  setMigrationContext,
  takeSettingsWarnings,
} from "./settings.js";
import { getAgentDir } from "./agent-dir.js";
import { retryAfterHeaderMs } from "./retry-after.js";
import { errMsg, logErr } from "./util.js";
import { getExtensionVersion } from "./telemetry.js";
import { type NativeUsageRecord } from "./native-usage.js";
import { bindNativeUsageRecorder } from "./native-operation-context.js";

/** Narrow injectable seam for deterministic model-registry refresh tests. */
export const __harness: {
  ensureCustomModels: () => Promise<string[]>;
} = {
  ensureCustomModels: defaultEnsureCustomModels,
};

/**
 * Check whether the openrouter provider has auth configured.
 * Checks auth.json and the OPENROUTER_API_KEY environment variable.
 * Best-effort: Pi supports other auth mechanisms (OAuth, API key helpers)
 * that this check won't detect, but those are edge cases.
 * Returns true if auth is likely missing.
 */
export async function isOpenRouterAuthMissing(): Promise<boolean> {
  // Check environment variable first (fast path)
  if (process.env.OPENROUTER_API_KEY) return false;

  // Check auth.json
  try {
    const raw = await readFile(join(getAgentDir(), "auth.json"), "utf-8");
    const auth = JSON.parse(raw);
    if (auth.openrouter?.key && typeof auth.openrouter.key === "string") return false;
  } catch {
    // File doesn't exist or is invalid — auth is missing
  }

  return true;
}

export default function piWebResearchExtension(pi: ExtensionAPI) {
  // `Pi` 1.8.0 exposes usage accounting on ExtensionAPI. ExtensionContext
  // neither declares nor implements that method. Bind this factory invocation's
  // optional method to its own tool registrations so concurrent SDK sessions
  // cannot charge one another. Older hosts keep the previous behaviour.
  const usageApi = pi as unknown as {
    appendUsage?: (record: NativeUsageRecord) => void;
  };
  const recorder =
    typeof usageApi.appendUsage === "function" ? usageApi.appendUsage.bind(usageApi) : undefined;

  // ═══════════════════════════════════════════════
  // Tool registration
  // ═══════════════════════════════════════════════
  pi.registerTool({
    ...intelliSearchTool,
    execute: bindNativeUsageRecorder(intelliSearchTool.execute, recorder),
  });
  pi.registerTool({
    ...intelliExtractTool,
    execute: bindNativeUsageRecorder(intelliExtractTool.execute, recorder),
  });
  pi.registerTool({
    ...intelliCollateTool,
    execute: bindNativeUsageRecorder(intelliCollateTool.execute, recorder),
  });
  pi.registerTool({
    ...intelliResearchTool,
    execute: bindNativeUsageRecorder(intelliResearchTool.execute, recorder),
  });

  // ═══════════════════════════════════════════════
  // Provider-response monitoring
  // ═══════════════════════════════════════════════
  // Watch for rate-limiting (429) and server errors (5xx) from the providers
  // our tools use (OpenRouter for search, extract, and collate).
  // This catches issues that slip through the per-call onResponse hook in
  // llm.ts — e.g. when the agent itself calls these providers outside our
  // tools, or when a 429 arrives on a streaming response that our onResponse
  // hook didn't catch.
  //
  // sessionActive guards against stale ctx after session replacement (/new,
  // /resume, /fork). In-flight requests from the old session can still fire
  // after_provider_response through the invalidated runtime, and touching
  // ctx.ui on a stale runtime throws.
  let sessionActive = true;
  let lastRateLimitNotified = 0;
  pi.on("after_provider_response", (event, ctx) => {
    if (!sessionActive) return;
    // ctx.hasUI is false in print/json mode, where setStatus is a no-op.
    // Skip the work entirely so pi -p / --mode json runs stay clean.
    if (!ctx.hasUI) return;
    try {
      if (event.status === 429) {
        // Debounce: only notify once per 30 seconds
        const now = Date.now();
        if (now - lastRateLimitNotified > 30_000) {
          lastRateLimitNotified = now;
          const delay = retryAfterHeaderMs(event.headers["retry-after"], now);
          ctx.ui.setStatus(
            "pi-intelli-search:ratelimit",
            `⏳ Rate limited — retry ${delay === undefined ? "shortly" : `after ${Math.ceil(delay / 1000)}s`}`,
          );
        }
      } else if (event.status < 400) {
        // Clear rate-limit status on success
        ctx.ui.setStatus("pi-intelli-search:ratelimit", undefined);
      }
    } catch {
      // ctx is stale — session was replaced while request was in-flight
      sessionActive = false;
    }
  });

  // ═══════════════════════════════════════════════
  // Session lifecycle
  // ═══════════════════════════════════════════════
  // On first session_start, merge Perplexity Sonar models into models.json.
  // registerProvider("openrouter", { models }) would REPLACE all OpenRouter
  // models — destructive. models.json merges by id instead.
  // This event fires after the runner initializes, so we can safely
  // trigger a model registry refresh if we added new models.
  //
  // Also handles version tracking and deprecation notices. On upgrade,
  // checks whether the user is still using flat intelli* settings keys
  // and shows a non-blocking notification suggesting migration to the
  // nested pi-intelli-search namespace.
  let modelsChecked = false;
  pi.on("session_start", async (_event, ctx) => {
    sessionActive = true;
    invalidateSettingsCache();

    // ctx.hasUI is false in print/json mode, where notify is a no-op.
    // Route every user-facing notice through this guard so non-interactive
    // runs (pi -p, --mode json) skip the TUI call cleanly.
    const notify = (message: string, level: "info" | "warning") => {
      if (ctx.hasUI) ctx.ui.notify(message, level);
    };

    if (!modelsChecked) {
      modelsChecked = true;

      try {
        const added = await __harness.ensureCustomModels();
        if (added.length > 0) {
          // We wrote new models to models.json. Refresh the registry so they're
          // available immediately without restarting pi. refresh() has been public
          // on ModelRegistry throughout the package's history; Pi 0.84.0 widened
          // it from (): Promise<void> to (options?: ModelsRefreshOptions):
          // Promise<ModelsRefreshResult>, which is what invalidated the local
          // cast this code used to carry. The direct call is compatible with the
          // whole peer range (>=0.80.8). The return value is intentionally
          // ignored: a provider catalog failure should not block session startup.
          try {
            await ctx.modelRegistry.refresh();
          } catch (refreshErr: unknown) {
            logErr(`Model registry refresh failed: ${errMsg(refreshErr)}`);
          }
          notify(
            `[pi-intelli-search] Added models: ${added.join(", ")}. Use /model to select them.`,
            "info",
          );
        }
      } catch (err: unknown) {
        const message = errMsg(err);
        notify(`[pi-intelli-search] Warning: could not update models.json: ${message}`, "warning");
      }
    }

    // Auth pre-flight: warn if OpenRouter has no configured key.
    // With default settings, all three pipeline stages need OpenRouter.
    // This is a best-effort early warning. The tool itself will throw
    // a clearer error at execution time if the key is truly missing.
    try {
      const authMissing = await isOpenRouterAuthMissing();
      if (authMissing) {
        notify(
          `[pi-intelli-search] No OpenRouter API key found. ` +
            `This extension requires one. Run /login or add 'openrouter' to auth.json.`,
          "warning",
        );
      }
    } catch (err: unknown) {
      // Auth check is best-effort; never block session startup
      logErr("Auth check failed:", err);
    }

    // Version tracking, default migration, and settings deprecation notice
    try {
      // Version file lives in the agent directory (global to the extension
      // installation), not in the project-relative .search/ cache. This
      // ensures version tracking works regardless of which directory the
      // user runs pi from.
      const agentDir = getAgentDir();
      const versionPath = join(agentDir, ".pi-intelli-search-version.json");
      const currentVersion = await getExtensionVersion();
      let previousVersion: string | undefined;

      try {
        const raw = await readFile(versionPath, "utf-8");
        const meta = JSON.parse(raw);
        previousVersion = meta.version;
      } catch {
        // No previous version file — fresh install or cleared state
      }

      if (previousVersion && previousVersion !== currentVersion) {
        // Check for migration changes BEFORE setting the migration
        // context. loadSettings() applies pendingMigration in-memory,
        // so we must detect changes on the raw (unmigrated) settings.
        try {
          const userSettings = await loadSettings({
            cwd: ctx.cwd,
            projectTrusted: ctx.isProjectTrusted(),
          });
          const { changes } = migrateDefaults(previousVersion, currentVersion, userSettings);
          if (changes.length > 0) {
            notify(
              `[pi-intelli-search] Default models updated:\n` +
                changes.map((c) => `  ${c}`).join("\n") +
                "\n" +
                `Update your settings.json to make these permanent.`,
              "warning",
            );
          }
        } catch (err: unknown) {
          // Migration is best-effort; never block session startup
          logErr("Default migration error:", err);
        }

        // Set migration context so subsequent loadSettings() calls
        // (from tools) get the migrated defaults in-memory.
        // Invalidate the cache so loadSettings() rebuilds with
        // pendingMigration applied (the earlier call for notification
        // populated the cache without migration).
        setMigrationContext(previousVersion, currentVersion);
        invalidateSettingsCache();
      }

      // Write current version AFTER migration succeeds, so a failed
      // migration doesn't permanently strand the user on stale defaults.
      await mkdir(agentDir, { recursive: true });
      await writeFile(
        versionPath,
        JSON.stringify({ version: currentVersion, settingsFormat: "nested" }, null, 2) + "\n",
      );

      // Flat key deprecation notice — check on every session_start,
      // not just on upgrade, to catch fresh-install users who
      // copy-paste deprecated flat keys from old docs/blog posts.
      try {
        const flatKeysExist = await hasFlatKeys({
          cwd: ctx.cwd,
          projectTrusted: ctx.isProjectTrusted(),
        });
        if (flatKeysExist) {
          notify(
            `[pi-intelli-search] Flat 'intelli*' settings keys are deprecated. ` +
              `Nest them under 'pi-intelli-search' in settings.json. ` +
              `See CHANGELOG.md for details.`,
            "warning",
          );
        }
      } catch {
        // Flat key check is best-effort; never block session startup
      }
    } catch (err: unknown) {
      // Version tracking is best-effort; never break session startup
      logErr("Version tracking error:", err);
    }

    // Tuning validation notice. loadSettings() drops an out-of-range value so
    // the default applies, and records why; a silent fallback would leave the
    // user believing a cap of 300,000 took effect.
    try {
      await loadSettings({ cwd: ctx.cwd, projectTrusted: ctx.isProjectTrusted() });
      for (const warning of takeSettingsWarnings()) notify(warning, "warning");
    } catch (err: unknown) {
      // Validation is best-effort; never block session startup
      logErr("Settings validation error:", err);
    }
  });

  // ═══════════════════════════════════════════════
  // Session shutdown
  // ═══════════════════════════════════════════════
  // Prevent after_provider_response handlers from touching ctx.ui after
  // the session runtime is torn down (e.g. /new leaves in-flight requests).
  pi.on("session_shutdown", () => {
    sessionActive = false;
    modelsChecked = false;
  });
}
