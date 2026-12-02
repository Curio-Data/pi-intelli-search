# `Pi` Configuration

Choose a [recipe](#configuration-recipes) for a complete native settings example, [select models](#model-configuration) for individual stages, or look up a shared key and its default in the [research tuning reference](TUNING.md). The [Model Context Protocol (MCP) server configuration](MCP.md#configuration) uses a different format.

## Configuration Recipes

These recipes configure the native `Pi` extension. For MCP configuration, select models under `models` and tuning under `tuning` in the [standalone configuration file](MCP.md#configuration); do not copy the native settings wrapper.

To apply a recipe, merge the keys to change into `pi-intelli-search` in the active agent directory's `settings.json` (`~/.pi/agent/settings.json` by default). For one trusted project, use `<project>/.pi/settings.json` instead. Save valid JavaScript Object Notation (JSON) and start a fresh session. Recipes 2 and 3 include the default extraction and synthesis models; omit those assignments to keep existing model choices.

Within each file, a key under `pi-intelli-search` takes precedence over its deprecated flat `intelli*` alias. The loader then applies valid project overrides to the global settings. A model selection or `searchWebSearch` block replaces the entire value for that key; supply the required fields together.

| Purpose | Recipe |
|---|---|
| Works immediately, nothing to write | [Zero Configuration](#recipe-1-zero-configuration) |
| A chat model plus the web search server tool | [Web Search Tool + Nano](#recipe-2-web-search-tool--nano) |
| Sonar Pro Search via a model swap | [Sonar Pro Search](#recipe-3-sonar-pro-search) |
| The pre-0.13 page count | [Pin Eight Pages](#recipe-4-pin-eight-pages) |
| Change both text-processing models | [Extraction and Collation Models](#recipe-5-economy-extract-and-collate) |
| Change only the synthesis model | [Collation Model](#recipe-6-stronger-collation) |
| A free-tier or shared OpenRouter key | [Free-Tier Resilience](#recipe-7-free-tier-resilience) |
| A different search model for one repo only | [Per-Project Override](#recipe-8-per-project-override) |
| Wide runs with a large-context collate model | [Large-Context Collation](#recipe-9-large-context-collation) |
| Reduce input, output and budget retries | [Smaller Research Budgets](#recipe-10-bounded-time-and-spend) |

[`test/config-recipes.test.ts`](../test/config-recipes.test.ts) reads every recipe's block from this guide and checks that the loader applies each key and leaves the rest at their defaults; it also runs the page-count and extract-input caps through the pipeline. Live runs cover the recipes that depend on a real provider or host: recipes 2 and 3 in `08_websearch_tool.sh` and `09_sonar_pro_search.sh`, and recipes 1, 5, 6, 8 and 10 concurrently in [`test/e2e/10_config_recipes.sh`](../test/e2e/10_config_recipes.sh). Each script's header states what it proves.

### Recipe 1: Zero Configuration

After [authenticating the provider](PI.md#prerequisites), no extension settings are needed. Sonar searches the web; MiniMax M3 reads the pages and combines the evidence. When the call omits `maxUrls`, the budget is ten pages per question. Reports are saved under `.search/`.

### Recipe 2: Web Search Tool + Nano

An OpenRouter chat model with server-tool support can use live search through `openrouter:web_search`; search does not require a search-native model family. The September 2026 probe estimate for this pairing is ≈$0.008 per search, not a lowest-cost ranking. In that configuration, `reasoning: "minimal"` leaves more of the completion budget available for answer text; unconstrained reasoning can consume it.

```jsonc
{
  "pi-intelli-search": {
    "searchModel": {
      "provider": "openrouter",
      "model": "openai/gpt-5-nano"
    },
    "searchWebSearch": {
      "enabled": true,
      "engine": "exa",
      "maxResults": 8,
      "reasoning": "minimal"
    },
    "extractModel": {
      "provider": "openrouter",
      "model": "minimax/minimax-m3"
    },
    "collateModel": {
      "provider": "openrouter",
      "model": "minimax/minimax-m3"
    }
  }
}
```

### Recipe 3: Sonar Pro Search

Agentic multi-step search on the Perplexity stack, reached through a settings-only model swap. The recorded estimate is ≈$0.05 per search ($18 per 1,000 requests plus tokens); it is not a comparative quality measurement. `searchWebSearch` is disabled explicitly so this recipe also applies after previously enabling the tool.

```jsonc
{
  "pi-intelli-search": {
    "searchModel": {
      "provider": "openrouter",
      "model": "perplexity/sonar-pro-search"
    },
    "searchWebSearch": {
      "enabled": false
    },
    "extractModel": {
      "provider": "openrouter",
      "model": "minimax/minimax-m3"
    },
    "collateModel": {
      "provider": "openrouter",
      "model": "minimax/minimax-m3"
    }
  }
}
```

### Recipe 4: Pin Eight Pages

Use these settings for a default of eight pages per question while allowing an explicit request for up to sixteen. To make eight a hard limit instead, also set `maxUrls` to eight.

```jsonc
{
  "pi-intelli-search": {
    "defaultUrls": 8,
    "maxUrls": 16
  }
}
```

<a id="recipe-5-economy-extract-and-collate"></a>
### Recipe 5: Extraction and Collation Models

This example changes the model used to read each page and the model used to combine the extractions. Search stays on its existing model. Compare both input and output prices: the extraction model reads each selected page separately.

```jsonc
{
  "pi-intelli-search": {
    "extractModel": {
      "provider": "openrouter",
      "model": "google/gemini-3.7-flash"
    },
    "collateModel": {
      "provider": "openrouter",
      "model": "google/gemini-3.7-flash"
    }
  }
}
```

Convert `extractMaxChars` to an estimated input-token budget (the default 400K chars is ≈100K tokens), then add prompt tokens and reserve room for the largest enabled extraction attempt, including any larger-budget retries. Lower the character limit if that total exceeds the model's token window.

<a id="recipe-6-stronger-collation"></a>
### Recipe 6: Collation Model

Set only `collateModel` to change how the extractions are synthesised. To compare two synthesis models without also changing their evidence, supply the same saved extractions to each.

```jsonc
{
  "pi-intelli-search": {
    "collateModel": {
      "provider": "openrouter",
      "model": "openai/gpt-5-mini"
    }
  }
}
```

### Recipe 7: Free-Tier Resilience

For an observed account limit of approximately 0.33 requests per second, the default fan-out of up to 4 concurrent extractions can exceed the limit. Space the extraction calls, allow more attempts, shrink the page count and limit batches to five entries, two at a time. The throttle spaces extraction calls only; concurrent batch entries can still issue search and collation calls together. This recipe is a response to observed limits, not a provider-wide quota claim about free-tier keys.

```jsonc
{
  "pi-intelli-search": {
    "defaultUrls": 5,
    "minRequestIntervalMs": 3000,
    "extractionConcurrency": 2,
    "batchExtractionConcurrency": 2,
    "batchConcurrency": 2,
    "maxBatchEntries": 5,
    "llmRetryAttempts": 4,
    "llmTimeoutMs": 120000
  }
}
```

Choose pacing, concurrency and retry settings from observed account and provider rate limits, whether the key is paid, free-tier or shared. Leave the throttle off when the account handles the default fan-out without rate-limit failures. The explicit `llmTimeoutMs` retains the current default while this recipe changes pacing, concurrency and retry attempts.

### Recipe 8: Per-Project Override

A trusted project can override individual keys for one repository only. Put the override in `<project>/.pi/settings.json`; everything not listed keeps its global value.

```jsonc
{
  "pi-intelli-search": {
    "searchModel": {
      "provider": "openrouter",
      "model": "perplexity/sonar-pro-search"
    },
    "cacheDir": ".search-client-x"
  }
}
```

This project now uses Sonar Pro Search and its own cache directory. If the global file enables `searchWebSearch`, the project inherits it. To use Sonar without the server tool, also disable that setting as in [Recipe 3](#recipe-3-sonar-pro-search).

### Recipe 9: Large-Context Collation

Two limits determine how much extraction text reaches synthesis. `collationSourceMaxTokens` limits each source separately: the default represents 128,000 characters at the planner's estimate of four characters per token. This is a text-length estimate, not the extraction model's output-token count. `collationInputBudgetTokens` then limits the combined input, including escaped text and source headers. With many long extractions the aggregate limit can still shorten or omit sources.

This example raises the aggregate budget for a larger-context model. It does not change the per-source limit.

```jsonc
{
  "pi-intelli-search": {
    "collateModel": {
      "provider": "openrouter",
      "model": "google/gemini-3.7-flash"
    },
    "collationInputBudgetTokens": 600000
  }
}
```

Keep the budget, the prompts and the largest retried synthesis cap (32,000 tokens with the defaults) within the model's context. Check the trim notice to see which limit applied. Raising the aggregate budget cannot restore text already cut by the per-source limit. If the larger allowance admits more text, that text contributes to billed input; see [Cost](ARCHITECTURE.md#cost-estimate) and [Collation Input Budget](ARCHITECTURE.md#collation-input-budget).

<a id="recipe-10-bounded-time-and-spend"></a>
### Recipe 10: Smaller Research Budgets

These settings restore the 0.21.0 input and synthesis limits and disable retries that increase the output cap. They limit work per call without setting a deadline or price ceiling for the whole run.

```jsonc
{
  "pi-intelli-search": {
    "outputBudgetRetries": 0,
    "extractMaxChars": 150000,
    "collationMaxTokens": 4000
  }
}
```

Only the first 150,000 characters of each page reach extraction; the omitted part can contain the answer. An extraction that exhausts its cap without visible text fails for that page. At the 4,000-token synthesis cap, research keeps nonempty text with a truncation warning only if it passes source validation. Otherwise the outcome is `collate-failed`. MiniMax M3 exhausted this cap in the runs that prompted the 0.22.0 change.

Timeouts and transient errors can still trigger transport retries. For a short host deadline, consider fewer pages and fewer `llmRetryAttempts`. See the [timeout schedule](ARCHITECTURE.md#output-budget-retry) and [what to check before repeating a call](RESEARCH-RESULTS.md#truncated-or-trimmed-results).

## Model Configuration

Both packages select models independently for search, extract and collate. The configuration below is for the native `Pi` extension. Generic MCP registration requires explicit OpenRouter selections for all three roles in its [configuration file](MCP.md#configuration); Codex and DeepSeek Harness modes supply the documented defaults when no per-user file exists.

Native defaults are chosen for cost-efficiency. Registered, authenticated models from built-in providers, [OpenRouter](https://openrouter.ai) or other extensions can replace them, subject to role suitability and context limits. Search needs grounding or supported web-search tools; registry access alone does not establish that capability.

| Stage   | Default                       | Config Key              |
| ------- | ----------------------------- | ----------------------- |
| Search  | `openrouter/perplexity/sonar` | `searchModel`           |
| Extract | `openrouter/minimax/minimax-m3` | `extractModel`      |
| Collate | `openrouter/minimax/minimax-m3` | `collateModel`      |

<a id="why-openrouter-for-sonar"></a>
### OpenRouter Routing for Sonar

The default search model, [_Perplexity Sonar_](https://docs.perplexity.ai), runs through OpenRouter. One key therefore covers search and the two default text-processing stages. The extension adds missing Sonar entries to `models.json` without replacing existing definitions. Registration makes the name available in `Pi`; only a successful search checks the account's access. See [Verify Installation](PI.md#verify-installation).

### Source Harvesting from Citations

Some search providers return citations separately from links in the answer. The extension looks for both without any extra configuration. Research considers explicit links first, then additional addresses recovered from citations, then inferred addresses. It applies the page limit after combining them. A high `stages.search.annotationsHarvested` count in `meta.json` therefore does not mean that many pages were fetched. See [Native Citation Harvesting](ARCHITECTURE.md#native-citation-harvesting) for the host-specific mechanism.

See [Numbered Search Sources](RESEARCH-RESULTS.md#numbered-search-sources) to match the answer's citation markers with entries in the Sources list.

### OpenRouter Web Search Server Tool

The search stage normally relies on a search-native model (default: _Sonar_). The `searchWebSearch` setting decouples it: [OpenRouter](https://openrouter.ai)'s `openrouter:web_search` server tool gives the configured chat model access to live web search, so the pipeline is not tied to any search-native model family. The model decides whether and how many times to search, and search charges depend on the engine, the number of server-side searches, and token usage. `maxResults` limits results per search and `maxUrls` limits pages fetched; neither caps total search spend.

`searchWebSearch` requires `searchModel.provider` to be `openrouter`. The tool ID is OpenRouter-specific; on any other provider the setting is ignored without warning.

A probe-validated pairing (2026-09): `openai/gpt-5-nano` with engine `exa` and `reasoning: "minimal"`, at ≈$0.008 per search with 5-17 cited sources:

```jsonc
{
  "pi-intelli-search": {
    "searchModel": {
      "provider": "openrouter",
      "model": "openai/gpt-5-nano"
    },
    "searchWebSearch": {
      "enabled": true,
      "engine": "exa",
      "maxResults": 8,
      "reasoning": "minimal"
    }
  }
}
```

#### searchWebSearch Keys

For the fields, defaults and supported engines, see the [shared web search tool reference](TUNING.md#web-search-tool). A trusted project's `searchWebSearch` object replaces the global one. On the native route, an unrecognised engine is omitted from the request and a finite numeric `maxResults` is rounded and clamped to 1 through 25. An engine can impose a lower limit.

The extension exposes a subset of the server tool's parameters. Upstream `mode`, `max_uses`, `max_total_results`, `max_characters`, and `user_location` are not settable through this block. The `firecrawl` engine additionally requires a separate [_Firecrawl_](https://www.firecrawl.dev/) account configured with OpenRouter (bring your own key, or BYOK); the other engines bill through OpenRouter credits.

### Choosing an Alternative Search Configuration

All three options use the same OpenRouter account. The costs below are September 2026 estimates, not current quotes or spending limits:

| Option | Model | Setting | Cost per Search |
|---|---|---|---|
| Server tool | `openai/gpt-5-nano` + `engine: "exa"` | `searchWebSearch.enabled: true` | ≈$0.008 |
| Model swap | `perplexity/sonar-pro-search` | Set `searchModel`; disable an inherited web search tool | ≈$0.05 |
| Current default | `perplexity/sonar` | none | ≈$0.007 |

The model swap is settings-only:

```jsonc
{
  "pi-intelli-search": {
    "searchModel": {
      "provider": "openrouter",
      "model": "perplexity/sonar-pro-search"
    },
    "searchWebSearch": {
      "enabled": false
    }
  }
}
```

The recorded estimate for `perplexity/sonar-pro-search` included a per-request fee as well as input and output tokens. Check the [model card](https://openrouter.ai/perplexity/sonar-pro-search) for current rates. Explicitly disabling `searchWebSearch` in the example makes it safe to apply after previously enabling the server tool: changing `searchModel` alone does not clear that separate setting.

### Swapping the Extract and Collate Model

[_MiniMax_](https://minimax.io) M3 through OpenRouter is the default for both roles. The [model benchmark](BENCHMARKS.md#decision-recorded) records why it was chosen and which differences were measured. To change either role, select a registered text model the account can run. Allow room for the page or combined extractions, the instructions and the largest enabled output attempt.

The following examples illustrate three configuration routes. Check that the selected model is registered and available to the account before using its identifier. Apply the relevant block in the user settings or a trusted project's settings. When upgrading an existing installation, also check the [model migration rule](#settings).

**Option A: Use a `Pi` Built-In Provider** (auth via `/login`):

```jsonc
{
  "pi-intelli-search": {
    "extractModel": {
      "provider": "openai",
      "model": "gpt-4o-mini"
    },
    "collateModel": {
      "provider": "openai",
      "model": "gpt-4o-mini"
    }
  }
}
```

**Option B: Use Another OpenRouter Model** (same key, no extra setup):

```jsonc
{
  "pi-intelli-search": {
    "extractModel": {
      "provider": "openrouter",
      "model": "google/gemini-2.0-flash-001"
    },
    "collateModel": {
      "provider": "openrouter",
      "model": "google/gemini-2.0-flash-001"
    }
  }
}
```

**Option C: Use a Model Provided by Another Extension** (for example, Z.Ai or local models):

```jsonc
{
  "pi-intelli-search": {
    "extractModel": {
      "provider": "zai",
      "model": "glm-5.1"
    },
    "collateModel": {
      "provider": "zai",
      "model": "glm-5.1"
    }
  }
}
```

The model must be registered in `Pi`'s model registry, have authentication configured and support the required text operation within its context and output limits. Run `/login` to set up built-in providers, or follow the extension's own setup for extension-provided models.

### Model Output Limits

Research reads the model's `maxTokens` from the `Pi` registry before increasing an exhausted output budget. For a custom model without that field, `Pi` supplies 16,384. If the registry limit is missing or incorrect for the chosen model, set `maxTokens` to the provider's documented **output** limit in `models.json`: use the provider's `models` entry for a custom model or `modelOverrides` for a built-in model. A larger context window is not a larger output limit. See [recovery after budget exhaustion](RESEARCH-RESULTS.md#truncated-or-trimmed-results) before repeating the call.

### Model Selection Guidance

For extraction and collation, the ideal model has:

- **Low Cost per Token:** Up to 10 extractions, 1 collation and 1 cache suggestion per default research run, before retries.
- **Good Instruction Following:** Must adhere to extraction prompts precisely.
- **Sufficient Context:** Cleaned pages can be ≈50K chars; long pages are truncated to `extractMaxChars`, ≈100K tokens at the default.

Compare models on the same saved material when the choice turns on how well they preserve a signature, distinguish conflicting sources or qualify a claim. Use the provider's current context limit and token rates for sizing and cost; the [benchmark results](BENCHMARKS.md#recorded-results) describe particular runs, not current prices or a general quality ranking.

### Required API Keys

One OpenRouter key covers all three default model roles. See [native authentication](PI.md#prerequisites) for `Pi` sign-in, `OPENROUTER_API_KEY` and `auth.json`. If a stage uses a different provider, authenticate that provider in `Pi` as well.

## Settings

This section describes native `Pi` settings. For the standalone server and its host plugins, see [Configuration](MCP.md#configuration) and [Tuning](MCP.md#tuning).

No configuration is required. To override defaults, use `~/.pi/agent/settings.json` or, for a trusted project, `<project>/.pi/settings.json` under the `pi-intelli-search` namespace. An untrusted project's file is ignored. For a trusted project, valid project values override global values for the same key.

Explicit tuning values are preserved on upgrade. Explicit model selections remain eligible for match-based migration when their provider and model match the upgrading version's historical default. Migration changes effective settings in memory, not the file (see `migrateDefaults()` in `src/settings.ts`).

To request five pages per question by default and cap each question at eight, merge these two keys into the existing `pi-intelli-search` settings. Use the whole example only when creating a file:

```json
{
  "pi-intelli-search": {
    "defaultUrls": 5,
    "maxUrls": 8
  }
}
```

### Settings Reference

Use the [research tuning reference](TUNING.md) for all shared keys, their defaults, units and integer ranges. Set them directly inside `pi-intelli-search`, not inside a `tuning` object. The three native model keys (`searchModel`, `extractModel` and `collateModel`) are separate; see [Model Configuration](#model-configuration) for their defaults and selection rules.

An out-of-range or non-integer tuning override is ignored with a warning at session start. A valid value in the other settings file still applies, or the built-in default if neither file has a valid value. Native `cacheDir` accepts absolute and parent-relative paths as well as workspace-relative ones. `browserFingerprint` can select other profiles supported by the installed fetch library.

`httpProxy` is a separate top-level `Pi` setting, not a `pi-intelli-search` namespace key; page fetching honours it too. Its default is unset. A global proxy can carry model requests as well as page fetches; it is not a fetch-only cost control.

The model retry and timeout settings apply inside `intelli_research`. The native standalone `intelli_search`, `intelli_extract` and `intelli_collate` tools retain one model attempt and no application-level timeout; they still accept cancellation. Provider connection limits are separate from the research pipeline's streaming-body timeout.

### Automatic llms-full.txt Discovery

Research looks for [supplementary documentation](RESEARCH-RESULTS.md#supplementary-documentation) after a successful synthesis. The probes add latency and honour cancellation. To skip them without changing page fetching or extraction, set `disableLlmsFullDiscovery` to `true` in the native settings.
