# Model Benchmarks

## Purpose

On 7 September 2026, the project compared models on one research task: rank ten popular [_Svelte_](https://svelte.dev/) component libraries and packages, using npm downloads or GitHub stars as evidence of popularity. [_Perplexity Sonar_](https://docs.perplexity.ai) searched for sources. Each candidate model both extracted evidence from the selected pages and wrote the report.

The project chose MiniMax M3 for release 0.14.0. Both of its baseline reports explained the ranking method, identified missing popularity data and flagged Svelte 5 compatibility issues. Neither Gemini report nor the single M2.7 report explained its method. This was a reason to prefer M3 for the task, not a general model ranking: live search did not supply identical pages on every run.

The [November batch studies](#batch-research-on-the-native-host) address a different decision: whether to submit several known questions together. For instructions on repeating the model comparison, see [Running and Extending](#running-and-extending).

## Methodology

### Fixed Stimulus

The requested search was “top 10 most popular Svelte components and packages Svelte UI component libraries 2026”. The extraction instructions asked for UI kits, chart and animation libraries, popularity measures and Svelte 5 support. The requested page limit was eight. The [benchmark script](../scripts/benchmark-models.sh) contains the exact query and focus prompt.

### Parameter Fidelity

The model comparison used the native `Pi` extension. In the headless runs, a host model was asked to issue one research call with the specified arguments. Run 1A used a direct in-session tool call with exactly controlled parameters instead. In both routes the candidate model extracted material from the pages and wrote the synthesis.

The current harness sets the default and maximum page counts to the requested budget, so omitting the page argument gives the same limit. It does not record the actual tool arguments. The saved query can be checked; the exact focus prompt, domain list and explicit page argument cannot be reconstructed from the printed result.

### Confounds and Limitations

Two models can give different rankings because they read different pages. Even a shared source address does not establish that the text retrieved at different times was identical. Interleaving runs reduces their separation in time; it does not hold the evidence fixed. The September durations measure elapsed research-operation time, not isolated model inference or the time taken by the host to start and answer.

## Recorded Results

`Duration` is research time. `Fetch Ok/Fail` counts successful and failed fetches. The other numeric columns count **characters**, with `K` denoting thousands. `Extract In` counts page text up to the input cap; it excludes prompt wrappers and is not billed token usage. `Extract Out` and `Collate Out` measure retained extraction text and synthesis text. `Per Page` is reproduced as recorded. The displayed values are consistent with dividing `Extract Out` by successful fetches, to the precision shown. This does not establish how the original average was calculated: a successful fetch need not have yielded a successful extraction.

The baseline used extension build 0.13.0 and Sonar search. Runs 2A, 1B, 2B and 3C used the headless predecessor of the current script. The [original record](https://github.com/Curio-Data/pi-intelli-search/blob/fc4832b3eeeb5fa2743d8a94c11364c3e717f8fd/docs/BENCHMARKS.md) names `google/gemini-3.8-flash` as the series' agent-loop model but does not separately identify the session that issued the 1A call.

| Run | Extract/Collate Model | Duration | Fetch Ok/Fail | Extract In | Extract Out | Per Page | Collate Out |
|-----|-----------------------|----------|---------------|------------|-------------|----------|-------------|
| 1A | gemini-3.8-flash | 42.8s | 7/1 | 73.0K | 21.5K | 3.1K | 8.0K |
| 2A | gemini-3.8-flash | 49.4s | 7/1 | 141.1K | 28.0K | 4.0K | 8.4K |
| 1B | minimax-m3 | 52.2s | 6/2 | 92.1K | 28.1K | 4.7K | 9.3K |
| 2B | minimax-m3 | 59.3s | 7/1 | 104.4K | 37.4K | 5.3K | 10.2K |
| 3C | minimax-m2.7 | 68.1s | 7/1 | 95.0K | 18.6K | 2.7K | 4.8K |

<a id="findings"></a>
### Baseline Findings

All five reports ranked shadcn-svelte first and Skeleton UI second; Flowbite Svelte placed in the top five. Runs 2A and 2B used different models but shared four source addresses and returned the same ten entries in the same order. Runs using the same model but different page sets changed up to three lower-ranked entries. That pattern is consistent with the choice of sources mattering; the study did not isolate its effect.

Sonar returned three addresses in every baseline search: `adminlte.io`, an `annauniversityplus.com` page that returned `404`, and an unrelated portfolio page the reports discarded. The other five addresses varied. M3's reports explained why GitHub stars had to stand in for unavailable authoritative npm figures, included the lower-star Kampsy-ui entry and flagged compatibility issues. The recorded assessment preferred this treatment of weak evidence to silently omitting an entry.

M3's two recorded `Per Page` figures were 4.7K and 5.3K characters, versus 3.1K and 4.0K for Gemini and 2.7K in the **one** M2.7 run. M3's two runs produced more extraction text than the M2.7 run. There was no second M2.7 run to test whether its result would recur. At the [_OpenRouter_](https://openrouter.ai) rates recorded that day, M3 and M2.7 both cost $0.30 per million input tokens and $1.20 per million output tokens; Gemini had lower unit prices. Both Gemini runs finished sooner than either M3 run, but their inputs differed.

### Decision Recorded

Release 0.14.0 changed the default extraction and synthesis model from M2.7 to M3. The decision combined the assessment of the reports, equal per-token rates and M3's advertised context window of ≈1M tokens. The cost estimate for a ten-page run rose from ≈$0.06 to ≈$0.09 on the *assumption* of twice as many extraction output tokens. The study measured characters, not tokens or the resulting charge. See [Cost Estimate](ARCHITECTURE.md#cost-estimate) for the workload assumptions and [native configuration](PI-CONFIGURATION.md#settings) for how model selections behave on upgrade.

### Harness Verification Series

On the evening of 7 September, run 4B used build 0.14.0 and `kimi-coding/k3` as the host model after a change to the headless harness. Earlier host runs had printed a tool call without executing it, despite a successful process exit. The check was whether a new research report actually existed.

| Run | Extract/Collate Model | Duration | Fetch Ok/Fail | Extract In | Extract Out | Per Page | Collate Out |
|-----|-----------------------|----------|---------------|------------|-------------|----------|-------------|
| 4B | minimax-m3 | 58.1s | 7/1 | 55.2K | 28.2K | 4.0K | 7.3K |

The saved cache name matched the baseline query, and M3's report explained its use of GitHub stars. Seven fetches succeeded. The recorded `Per Page` figure was 4.0K characters, below both baseline M3 figures. Dividing the 28.2K retained characters by seven successful fetches also gives 4.0K to the displayed precision. The record does not establish why the reported `Per Page` figure is lower.

### Late Series

Later that evening the runs alternated M3 and Gemini, still on build 0.14.0 with `kimi-coding/k3`, after an OpenRouter credit top-up. In run 5B the host printed the first call as text; the second attempt produced a report. This was an observed recovery, not just a successful exit code.

| Run | Extract/Collate Model | Duration | Fetch Ok/Fail | Extract In | Extract Out | Per Page | Collate Out |
|-----|-----------------------|----------|---------------|------------|-------------|----------|-------------|
| 5B | minimax-m3 | 63.4s | 7/1 | 139.3K | 40.1K | 5.7K | 10.9K |
| 3A | gemini-3.8-flash | 41.2s | 7/1 | 139.6K | 22.9K | 3.3K | 7.8K |
| 6B | minimax-m3 | 49.1s | 7/1 | 139.6K | 34.6K | 4.9K | 7.5K |
| 4A | gemini-3.8-flash | 34.8s | 7/1 | 55.2K | 20.5K | 2.9K | 6.2K |

Runs 5B, 3A and 6B fetched the same seven addresses. For one shared `dev.to` address, the recorded extraction lengths were 6.7K characters for M3 and 4.2K for Gemini. Only the M3 reports opened by stating their evidence base. The pages were not verified to be byte-identical. Both Gemini runs finished sooner than either M3 run; the timings do not establish that generating more text caused M3 to take longer.

The three reports sharing seven addresses ranked shadcn-svelte first. Run 4A put daisyUI first, citing more than 40,000 stars despite its framework-agnostic design, and ranked shadcn-svelte second. Skeleton UI appeared in the top three in all four reports. Runs 4A and 4B each recorded **55.2K input characters**. The rounded totals agree; the contents of the two fetches were not shown to match. The recorded decision continued to favour M3's explanation of the rankings.

### New-Model Series

Late on 7 September, three candidates ran twice each, with one M3 run for comparison. The order was M3, Qwen, GLM, DeepSeek, then Qwen, GLM and DeepSeek again. Build 0.14.0 and `kimi-coding/k3` remained in use. The provider catalogue did not list the requested `:nitro` variants at the time, so the runs used base model identifiers.

| Run | Extract/Collate Model | Duration | Fetch Ok/Fail | Extract In | Extract Out | Per Page | Collate Out |
|-----|-----------------------|----------|---------------|------------|-------------|----------|-------------|
| 7B | minimax-m3 (anchor) | 195.5s | 6/2 | 80.8K | 26.8K | 4.5K | 12.6K |
| 1Q | qwen3.6-35b-a3b | 83.6s | 7/1 | 86.5K | 22.9K | 3.3K | 5.8K |
| 1G | glm-5.3-flash | 78.1s | 7/1 | 55.2K | 19.3K | 2.8K | 7.4K |
| 1D | deepseek-v4-flash | 284.3s | 6/2 | 42.5K | 18.6K | 3.1K | 5.6K |
| 2Q | qwen3.6-35b-a3b | 89.6s | 7/1 | 131.3K | 18.8K | 2.7K | 0.9K |
| 2G | glm-5.3-flash | 103.8s | 7/1 | 55.2K | 18.3K | 2.6K | 5.8K |
| 2D | deepseek-v4-flash | 147.1s | 6/2 | 84.4K | 21.5K | 3.6K | 5.8K |

GLM stated its evidence base and cited the cache path. The assessment favoured it among the lower-priced candidates but found more detail in M3's reports. Qwen stated its popularity criteria twice, but report 2Q stopped at the heading for its fifth entry, Melt UI. That incomplete report counted against choosing Qwen as the default. DeepSeek cited sources in its ranking table but did not state its ranking method.

The recorded input/output rates per million tokens were $0.10/$0.25 for GLM, ≈$0.09/$0.18 for DeepSeek and $0.10/$0.90 for Qwen. These are unit prices, not measured run costs. The six challenger runs' recorded `Per Page` figures ranged from 2.6K to 3.6K characters, below M3's 4.5K in this series. GLM's 1.3M-token context window was advertised, not tested.

The M3 comparison run took 195.5 seconds, versus 49.1 and 63.4 seconds in the preceding series. The study measured elapsed time. It did not establish the cause of the variation. Qwen and GLM finished sooner than M3 in this series; one DeepSeek run was faster and the other slower.

### Queued-Model Series

Two deferred candidates ran later that night on the same build and host model. The series began with M3, then alternated `gpt-oss-120b` and `gpt-5.6-luna-pro`, twice each, using their base identifiers.

| Run | Extract/Collate Model | Duration | Fetch Ok/Fail | Extract In | Extract Out | Per Page | Collate Out |
|-----|-----------------------|----------|---------------|------------|-------------|----------|-------------|
| 8B | minimax-m3 (anchor) | 52.5s | 6/2 | 79.4K | 25.5K | 4.3K | 7.4K |
| 1O | gpt-oss-120b | 118.0s | 6/2 | 79.4K | 30.6K | 5.1K | 9.1K |
| 1L | gpt-5.6-luna-pro | 67.4s | 6/2 | 79.4K | 31.6K | 5.3K | 7.3K |
| 2O | gpt-oss-120b | 237.7s | 7/1 | 113.5K | 29.8K | 4.3K | 9.0K |
| 2L | gpt-5.6-luna-pro | 63.7s | 5/3 | 77.9K | 26.8K | 5.4K | 7.4K |

Both `gpt-oss-120b` reports named their sources and explained how they would resolve conflicts. Nevertheless, the assessment found unsupported figures in the ranking table: 13K stars and 150K weekly downloads for shadcn-svelte, against a sourced star count of ≈8.4K. Some page extractions were short (629, 951 and 1,186 characters). The decision against this model rested on the unsupported claims, not a demonstrated context limit. The largest page was 32K characters (≈8K tokens) and the synthesis input was estimated at ≈8K tokens, well within its listed 131K window. This workload could not establish how the model behaves near that limit.

The assessment preferred `gpt-5.6-luna-pro` among the premium alternatives. Its two syntheses were similar in length (7.3K and 7.4K characters) and opened with a list of source paths. Its listed context was 1.05M tokens and its recorded prices were $0.20 per million input tokens and $1.20 per million output tokens. M3 remained the default on the strength of its explanation of the ranking method.

## Batch Research on the Native Host

The November studies compared [whole sessions](#main-model-input-and-elapsed-time), [research tool calls](#research-tool-timings) and [agent choice](#agent-choice). The time intervals and cost records differ. The session comparison includes the main model's final answer; the direct tool timings exclude the host's agent loop.

### Main-Model Input and Elapsed Time

On 18 November 2026, two fresh `Pi` 1.5.2 sessions wrote an operations note from the same five questions about [_SQLite_](https://sqlite.org/): reader snapshots, checkpoints, durability, writer contention and live backups. One agent issued five research calls in sequence; the other requested one merged report for the five questions. Both used `openrouter/openai/gpt-6.2-sol` as the main model, the same extraction instructions and two pages per question. Each completed ten extractions, not necessarily from the same pages. The charge below is the main model's reported usage cost, not a reconciled invoice for the whole pipeline.

| Measure | Five Separate Calls | One Expansion Batch |
|---|---:|---:|
| Main-model requests, including the final answer | 6 | 2 |
| Input tokens on successive requests | 1,398; 2,409; 4,424; 5,653; 6,868; 9,295 | 1,424; 6,319 |
| Total main-model input tokens | 30,047 | 7,743 |
| Elapsed time for the whole session | 8 min 6 s | 2 min 59 s |
| Main-model charge (USD, rounded) | $0.0307 | $0.0231 |

Across the four intermediate requests, the main model received 19,354 input tokens. Each time the model issued the next query, its input included the conversation so far. Batching removed those four requests and gave the final request one merged result (18,699 characters) in place of five results (30,865 characters in total). Across the whole session, input fell by 22,304 tokens (≈74%) and elapsed time by 5 min 7 s (≈63%).

The input total counts cached context each time the model receives it. It measures input exposure, not tokens billed at the full input price: 21,932 tokens in the five-call session were cache reads. The main-model charge fell by ≈25%, not ≈74%. The study did not capture the search, extraction or synthesis charges for this pair.

The coordinating agent scored the two final notes under random labels before revealing their assignments. Both scored 10/10 against the same five criteria, one per question. One note gave a more precise backup-completion check; the other offered an additional way to handle writer contention. The grader flagged neither for materially unsafe advice. This was one pair on one topic, not evidence that the methods give equal answers in general.

### Research Tool Timings

The [17–18 November timing study](proposals/BATCH-STUDIES.md#recorded-outcomes) timed direct native tool calls on `Pi` 1.5.2 with extension build 0.23.0. Each query requested up to five pages, with `sqlite.org` as the preferred domain. The baseline sums the times for the same queries run one after another. An independent batch returned separate answers; an expansion batch also requested a merge. All six expansion runs in this comparison produced merged reports. Both allowed four active entries and eight shared extraction slots. A sequential call used four extraction slots, so the comparison includes the difference in extraction capacity.

| Queries | Repetition | Sequential Calls (s) | Independent Batch (s) | Expansion Batch (s) |
|---:|---:|---:|---:|---:|
| 2 | 1 | 100.5 | 84.6 | 138.0 |
| 2 | 2 | 48.4 | 24.1 | 44.1 |
| 5 | 1 | 472.9 | 222.3 | 404.5 |
| 5 | 2 | 161.5 | 58.8 | 83.1 |
| 10 | 1 | 474.4 | 157.6 | 270.5 |
| 10 | 2 | 265.2 (9 completed) | 158.6 (9 completed) | 158.1 (10 completed) |

For five questions, the independent batch took ≈53% and ≈64% less time than sequential calls in the two repetitions. The expansion batch took ≈14% and ≈49% less time. Each method extracted 25 pages per repetition, but not always the same pages. The two-query expansion took longer than separate calls in the first repetition, despite extracting nine pages rather than ten. The comparison does not isolate time spent on the merge. The second ten-query repetition did not complete equal work, so it supplies no like-for-like speed comparison.

With four extraction slots for both methods, the five-query independent batch took 285.5 s and 56.1 s, reductions of ≈40% and ≈65% from the corresponding sequential times. Increasing the batch pool from eight to sixteen slots shortened one five-query batch and lengthened the other. The results do not justify changing the default pool size.

### Agent Choice

The [study protocol](proposals/BATCH-STUDIES.md#recorded-outcomes) also gave the model two tasks without prescribing how to search. Of six sessions with batching available, one had an admitted expansion call, four had admitted single-query calls and one had no admitted research call. The other six sessions did not have batching available. Skills were disabled in both conditions. This measures tool choice under the study conditions, not the effect of loading a skill or an adoption rate across tasks.

## Running and Extending

### Harness

Running the [benchmark script](../scripts/benchmark-models.sh) spends OpenRouter credit. Use a new base directory on encrypted storage for each invocation: the script writes provider credentials into each model's isolated agent directory and does not clear an existing base. The default is `.tmp/bench-<stamp>` under the repository; `BENCH_BASE_DIR` overrides it. Install `Pi` and `jq` and supply `OPENROUTER_API_KEY` or an OpenRouter application programming interface (API) key login in `~/.pi/agent/auth.json`.

The script runs each argument once, in order. This example runs two models twice each, alternating them. It requests the September stimulus against live sources; it does not replay the September inputs. From the repository root:

```bash
npm run build
scripts/benchmark-models.sh \
  google/gemini-3.8-flash minimax/minimax-m3 \
  google/gemini-3.8-flash minimax/minimax-m3
```

The script starts a fresh headless host process for each candidate and asks it for one research call. The current host-model default is `qwen-token-plan/qwen3.8-max` if that provider has an API-key login, otherwise `openrouter/google/gemini-3.8-flash`. To select the host model used in the later September runs, set `BENCH_LOOP_MODEL=kimi-coding/k3` with an API-key login for that provider; the harness refuses OAuth logins. Changing `BENCH_QUERY`, `BENCH_FOCUS` or `BENCH_MAX_URLS` starts a new comparison series.

1. Include at least one previously measured model in the same sitting. Interleave models and run each at least twice to see whether differences recur.
2. Before recording a row, check that its cache folder belongs to this invocation, `query.txt` matches the requested query and `meta.json` records a completed outcome, a successful fetch and nonempty synthesis. The script stops retrying when it finds a cache directory and only warns on a query mismatch. Neither a printed row nor a successful process exit proves that research completed.
3. Record the date, build, host model, candidate models and actual page inputs where available. To compare output at the same address, match the full source address in the saved headers; to isolate model effects, also verify identical input text and call conditions. For new per-page averages, state the denominator, for example retained output characters per successful extraction.
4. Append new measurements rather than altering the historical rows. The report, telemetry, extractions and selected page representations are under `<base>/<label>/cwd/.search/<slug>/`. Retain the supporting material needed to check the published comparison separately from disposable benchmark scratch.
