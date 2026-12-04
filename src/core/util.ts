// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd

// Shared utilities

import { domainToASCII } from "node:url";
import type { ModelCompletion, ModelUsage } from "./contracts.js";
import { TOP_LEVEL_DOMAINS } from "./tlds.js";

/** True when reported completion tokens reached the requested cap, meaning
 *  the model's output (visible text plus any hidden reasoning) was cut off.
 *  Missing usage is not zero usage: an absent value never reports
 *  exhaustion. */
export function budgetExhausted(
  usage: ModelUsage | undefined,
  maxTokens: number | undefined,
): boolean {
  if (usage?.output == null || maxTokens == null) return false;
  return usage.output >= maxTokens;
}

/** True when generation stopped at the output cap: the adapter reported finish
 *  reason "length", or reported usage reached the cap. Nonempty text is then
 *  truncated. */
export function completionTruncated(
  completion: Pick<ModelCompletion, "usage" | "finishReason">,
  maxTokens: number | undefined,
): boolean {
  return completion.finishReason === "length" || budgetExhausted(completion.usage, maxTokens);
}

/** True when the completion budget was exhausted with (almost) the whole cap
 *  spent on hidden reasoning, i.e. a reasoning-only response with no visible
 *  text. Used to classify a failed call as budget exhaustion rather than
 *  another error; absent usage falls back to false. */
export function reasoningOnlyCompletion(
  usage: ModelUsage | undefined,
  maxTokens: number | undefined,
): boolean {
  if (usage?.output == null || usage.reasoning == null || maxTokens == null) return false;
  return usage.output >= maxTokens && usage.reasoning >= usage.output - 1;
}

/**
 * Thrown by a model adapter when a completion stopped at the output cap
 * without visible text (hidden reasoning consumed the budget). The marker
 * property survives adapter error wrapping (copy it with
 * markOutputBudgetExhausted), so operations can retry with a larger budget
 * without parsing message text, and the shared policy does not retry it at
 * the same cap.
 */
export class OutputBudgetExhaustedError extends Error {
  readonly outputBudgetExhausted = true;
  constructor(message: string) {
    super(message);
    this.name = "OutputBudgetExhaustedError";
  }
}

export function isOutputBudgetExhausted(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { outputBudgetExhausted?: unknown }).outputBudgetExhausted === true
  );
}

/** Carry the budget-exhaustion marker from `from` onto a wrapping error. */
export function markOutputBudgetExhausted<E extends Error>(error: E, from: unknown): E {
  if (isOutputBudgetExhausted(from))
    Object.defineProperty(error, "outputBudgetExhausted", { value: true, enumerable: false });
  return error;
}

export function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
}

/**
 * Create a properly-typed text content object for tool results.
 */
export function textContent(text: string): { type: "text"; text: string } {
  return { type: "text" as const, text };
}

/** Extract a human-readable message from an unknown thrown value. */
export function errMsg(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** Bounded single-line failure reason shared by results, reports and details. */
export function failureDetail(message: string): string {
  const line = message.replace(/\s+/g, " ").trim();
  return line.length > 300 ? `${line.slice(0, 299).trimEnd()}…` : line;
}

function comparisonHostname(url: string): string {
  return domainToASCII(new URL(url).hostname).toLowerCase().replace(/^www\./, "");
}

/** Compare hostnames only: lowercase, IDN-normalise and remove one leading
 *  `www.` from each side. No public-suffix or site-ownership inference. */
export function redirectedToDifferentHost(url: string, finalUrl?: string): boolean {
  if (!finalUrl) return false;
  try {
    return comparisonHostname(url) !== comparisonHostname(finalUrl);
  } catch {
    return false;
  }
}

/** Unified marker appended whenever page content is truncated to a char cap. */
export const TRUNCATED_MARKER = "\n\n[TRUNCATED]";

/** Truncate `content` to `maxChars`, appending the unified truncation marker. */
export function truncateContent(content: string, maxChars: number): string {
  if (content.length <= maxChars) return content;
  return content.slice(0, maxChars) + TRUNCATED_MARKER;
}

/**
 * Map over `items` running at most `concurrency` tasks concurrently.
 *
 * A bounded worker pool: each worker pulls the next index, runs `fn`, stores
 * the result by index (input order preserved), then fires `onSettled`. This
 * caps how many expensive operations (network fetches, LLM calls) run at once,
 * so a wide result set cannot launch dozens of simultaneous requests and trip
 * provider rate limits.
 *
 * Workers stop pulling new work once `signal` aborts: in-flight tasks finish
 * but no new ones start, and indices that never ran are left `undefined`.
 * `fn` is expected to handle its own errors and resolve to a result; a throw
 * propagates and rejects the returned promise (matching Promise.all).
 */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>,
  opts?: {
    signal?: AbortSignal;
    onSettled?: (item: T, index: number, result: R) => void;
  },
): Promise<Array<R | undefined>> {
  const results: Array<R | undefined> = new Array(items.length).fill(undefined);
  let nextIndex = 0;
  const limit = Math.max(1, Math.min(concurrency, items.length));

  const worker = async () => {
    while (nextIndex < items.length) {
      if (opts?.signal?.aborted) return;
      const index = nextIndex++;
      const result = await fn(items[index], index);
      results[index] = result;
      opts?.onSettled?.(items[index], index, result);
    }
  };

  // Drain active workers before reporting a failure; callers may clean up shared resources.
  const settled = await Promise.allSettled(Array.from({ length: limit }, () => worker()));
  const failed = settled.find((r) => r.status === "rejected");
  if (failed?.status === "rejected") throw failed.reason;
  return results;
}

/** A counting semaphore shared by several worker pools. */
export interface Semaphore {
  /** Run `fn` while holding one permit; the permit is released however `fn` settles. */
  run<T>(fn: () => Promise<T>, signal?: AbortSignal): Promise<T>;
  /** Permits currently held. */
  readonly active: number;
  /** Callers waiting for a permit. */
  readonly waiting: number;
}

/**
 * Create a counting semaphore with `limit` permits (at least one).
 *
 * Several bounded pools can draw from one semaphore, so their combined
 * concurrency stays at `limit` however many pools run: the batch research
 * path shares one extraction pool across its entries this way. Waiters are
 * served first in, first out. A waiter whose `signal` aborts leaves the queue
 * and rejects with an AbortError without taking a permit.
 */
export function createSemaphore(limit: number): Semaphore {
  const permits = Math.max(1, Math.floor(limit));
  let active = 0;
  const queue: Array<() => void> = [];

  const acquire = (signal?: AbortSignal): Promise<void> => {
    if (signal?.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
    if (active < permits) {
      active++;
      return Promise.resolve();
    }
    return new Promise<void>((resolve, reject) => {
      const grant = () => {
        signal?.removeEventListener("abort", onAbort);
        active++;
        resolve();
      };
      const onAbort = () => {
        const at = queue.indexOf(grant);
        if (at >= 0) queue.splice(at, 1);
        reject(new DOMException("Aborted", "AbortError"));
      };
      queue.push(grant);
      signal?.addEventListener("abort", onAbort, { once: true });
    });
  };

  const release = () => {
    active--;
    queue.shift()?.();
  };

  return {
    async run<T>(fn: () => Promise<T>, signal?: AbortSignal): Promise<T> {
      await acquire(signal);
      try {
        return await fn();
      } finally {
        release();
      }
    },
    get active() {
      return active;
    },
    get waiting() {
      return queue.length;
    },
  };
}

/**
 * Sleep for `ms`, rejecting with an AbortError if `signal` aborts first.
 * Clears the timer on abort so it never leaks.
 */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Run `run` with a hard wall-clock timeout, returning whether the timeout
 * fired. A fresh AbortController is aborted after `timeoutMs`, combined with the
 * caller's `userSignal` (so Esc still cancels), and passed to `run`. Unlike an
 * HTTP-client request timeout, this bounds the *entire* operation — including a
 * stalled streaming body that has already returned 200 headers — provided `run`
 * honours the signal it is given.
 *
 * Returns `{ value, timedOut }`. `timedOut` is true only when our timer fired
 * (not when the user aborted). `timeoutMs <= 0`/undefined disables the timeout.
 */
export async function callWithAbortTimeout<T>(
  run: (signal: AbortSignal | undefined) => Promise<T>,
  timeoutMs: number | undefined,
  userSignal?: AbortSignal,
): Promise<{ value: T; timedOut: boolean }> {
  if (!timeoutMs || timeoutMs <= 0) {
    return { value: await run(userSignal), timedOut: false };
  }
  const ac = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ac.abort();
  }, timeoutMs);
  const signal = userSignal ? AbortSignal.any([userSignal, ac.signal]) : ac.signal;
  try {
    const value = await run(signal);
    return { value, timedOut };
  } catch (error) {
    if (timedOut && !userSignal?.aborted) throw new AttemptTimeoutError({ cause: error });
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/** Distinguishes an actual application timer from an ordinary provider exception. */
export class AttemptTimeoutError extends Error {
  constructor(options?: ErrorOptions) {
    super("Model attempt timed out", options);
    this.name = "AttemptTimeoutError";
  }
}

/** Decision returned by a {@link withRetry} classifier. */
export type RetryDecision = { retry: true; retryAfterMs?: number } | { retry: false };

export interface RetryOptions {
  /** Total attempts including the first try (>= 1). */
  attempts: number;
  /** Backoff base in ms. */
  baseDelayMs: number;
  /** Per-attempt delay cap in ms (also clamps any Retry-After hint). */
  maxDelayMs: number;
  signal?: AbortSignal;
  /** Injectable for tests; defaults to {@link sleep}. */
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  /** Injectable jitter source [0,1); defaults to Math.random. */
  random?: () => number;
  /** Observability hook fired before each backoff wait. */
  onRetry?: (info: { attempt: number; delayMs: number; reason: string }) => void;
}

/**
 * Run `fn` with bounded retries and full-jitter exponential backoff.
 *
 * After each attempt `classify(result, error)` decides whether to retry. A
 * resolved value is passed as `(result, undefined)` so a degraded success (e.g.
 * a pi-ai response with stopReason "error") can be retried without throwing; a
 * thrown error is passed as `(undefined, error)`.
 *
 * Backoff is `random() * min(maxDelayMs, baseDelayMs * 2**(attempt-1))`. A
 * `retryAfterMs` hint from the classifier acts as a floor, still clamped to
 * `maxDelayMs` so a hostile hint cannot stall the caller.
 *
 * On exhaustion the last resolved value is returned (so callers keep their own
 * error handling) or the last error is rethrown. Aborts short-circuit: a fired
 * signal stops further attempts and a sleep in progress rejects.
 */
export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  classify: (result: T | undefined, error: unknown) => RetryDecision,
  opts: RetryOptions,
): Promise<T> {
  const sleepFn = opts.sleep ?? sleep;
  const rand = opts.random ?? Math.random;
  const attempts = Math.max(1, opts.attempts);

  let lastResult: T | undefined;
  let lastError: unknown;
  let threw = false;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    throwIfAborted(opts.signal);
    threw = false;
    try {
      lastResult = await fn(attempt);
    } catch (err) {
      threw = true;
      lastError = err;
    }

    if (opts.signal?.aborted) break;

    const decision = classify(threw ? undefined : lastResult, threw ? lastError : undefined);
    if (!decision.retry || attempt === attempts) break;

    const exp = Math.min(opts.maxDelayMs, opts.baseDelayMs * 2 ** (attempt - 1));
    let delayMs = rand() * exp;
    if (decision.retryAfterMs != null) {
      delayMs = Math.min(Math.max(delayMs, decision.retryAfterMs), opts.maxDelayMs);
    }
    opts.onRetry?.({ attempt, delayMs, reason: threw ? "error" : "degraded" });
    await sleepFn(delayMs, opts.signal);
  }

  if (threw) throw lastError;
  return lastResult as T;
}

// Provider error text that indicates a transient, retryable condition. The
// OpenRouter path surfaces 429/5xx only as an errorMessage string (no status or
// headers post-hoc), so classification is necessarily text-based. The lists
// below mirror the audited host's retry classifier (pi-ai utils/retry.js,
// captured for 1.8.0), which the host applies to its agent-loop calls; this
// policy owns the extension's pipeline calls and keeps the same coverage,
// including the quota/billing exclusions that must fail fast instead of
// consuming the retry budget.
// Divergences are documented inline: the status-code group is upstream's
// verbatim and guards digit and letter adjacency on both sides. This policy
// has no host-side context-overflow pre-filter, so a delimited token count
// such as "128,500 tokens" can still match and retry (known limitation; bare
// digit runs like "150293" do not match). Retained historical extras:
// unbounded raw Node transport codes (now also covered upstream in bounded
// form), the standalone adapter's transient 402 wording, and separator-tolerant
// busy phrasings.
// Exported for the parity gate in test/util.test.ts, which holds these lists
// to the captured fixture (test/fixtures/pi-ai-retry-1.8.0.json). The gate
// does not read the installed host: run
// scripts/capture-retry-fixture.mjs --check <retry.js> at each host bump to
// detect upstream drift.
export const NON_RETRYABLE_LIMIT_PATTERNS = [
  // Subscription or account limits returned as 429 JSON error types. These are
  // permanent for the purposes of a retry loop, not transient throttles.
  "GoUsageLimitError",
  "FreeUsageLimitError",
  "Monthly usage limit reached",
  "available balance",
  // Generic quota/budget/billing exhaustion. `insufficient_quota` is OpenAI's
  // quota/billing error code; the other strings cover common gateway wording.
  "insufficient_quota",
  "out of budget",
  "quota exceeded",
  "billing",
  // Sign in with ChatGPT: the subscription's shared usage limit, which resets
  // after hours rather than seconds.
  "subscription_sharing_usage_limit_exceeded",
  // Sign in with ChatGPT on a ChatGPT Business plan: a usage limit set by the
  // workspace admin. Only the admin can raise it.
  "subscription_sharing_workplace_individual_usage_limit_exceeded",
  // Zhipu/Z.ai (open.bigmodel.cn) error code 1308: the plan's usage limit is
  // reached, sent as HTTP 429. It resets after hours, not seconds (pi #11537).
  // The lookahead keeps a different code such as 13089 from matching.
  '"code"\\s*:\\s*"?1308(?![0-9])',
];

export const RETRYABLE_PATTERNS = [
  // Generic provider load, HTTP status, and server-side transient failures.
  "overloaded",
  "server_busy",
  "servers are currently busy",
  "currently experiencing high demand",
  "model is at capacity",
  "admission ceiling",
  "rate.?limit",
  "too many requests",
  // formatBedrockError uses this prefix for ThrottlingException.
  "^throttling error:",
  "rate increased too quickly",
  // Status codes, upstream's verbatim form: the lookarounds reject codes
  // embedded in digits or letters (request ids, token counts such as
  // "150293 tokens") while still matching delimited ones. Underscore-adjacent
  // tokens ("HTTP_502_BAD_GATEWAY") match too; that is upstream's accepted
  // trade. This policy keeps no context-overflow pre-filter, so a delimited
  // count such as "128,500 tokens" can still retry (known limitation).
  "(?<![a-z0-9])(?:429|500|502|503|504|520|524|525)(?![a-z0-9])",
  // Also matches "The service is temporarily unavailable" (pi #10965).
  "service.?(?:is.?)?(?:temporarily.?)?unavailable",
  "provider.?(?:is.?)?temporarily.?unavailable",
  "server.?error",
  "internal.?error",
  // Wrapper/provider text for transient upstream failures, including OpenRouter
  // "Provider returned error" responses (pi #2264) and gateway wording such as
  // "The upstream provider returned an error" (pi #10842).
  "provider.?returned.?(?:an.?)?error",
  '"type"\\s*:\\s*"api_error"',
  "exceeded request buffer limit while retrying upstream",
  // Gateway failure relaying the upstream response stream, sent as an OpenAI
  // Responses `response.failed` event without an error code (pi #10920).
  "unable to forward upstream",
  // Other gateway upstream failures relayed as `response.failed` error codes
  // (pi #10920).
  "upstream.?request.?failed",
  "upstream_stream_read_error",
  "stream was interrupted",
  "http/?2 stream failed",
  // Gateway failures such as "upstream_error: upstream SSE stream failed".
  "upstream.?sse.?stream.?failed",
  // Network, proxy, and fetch transport failures, including raw-fetch failures
  // such as "upstream connect", "connection refused", and "reset before
  // headers" (pi #733), plus OpenRouter connection drops (pi #3317).
  "network.?error",
  "connection.?error",
  "connection.?refused",
  "connection.?lost",
  // Gateway mid-stream drop relayed as an Anthropic-style api_error event
  // (pi #12064; upstream since pi-ai 1.6.0).
  "connection.?closed",
  "other side closed",
  "fetch failed",
  // node-fetch system errors, e.g. the Google ADC OAuth token refresh used by
  // google-vertex. The reason is often empty (pi #10996).
  "request to \\S+ failed, reason:",
  "getaddrinfo",
  // Bare Node socket error codes, bounded so they do not match inside a longer
  // identifier (pi #12128; upstream since pi-ai 1.6.0).
  "(?<![a-z0-9_])(?:ECONNRESET|ECONNABORTED|ECONNREFUSED|ETIMEDOUT|EPIPE)(?![a-z0-9_])",
  "connection reset by peer",
  "ENOTFOUND",
  "EAI_AGAIN",
  "upstream.?connect",
  "reset before headers",
  "socket hang up",
  "socket connection was closed",
  "timed? out",
  "timeout",
  "terminated",
  // Unbounded raw Node transport codes retained from the pre-alignment
  // classifier. Upstream 1.6.0 covers these in the bounded group above; the
  // extras avoid narrowing the extension's existing matches.
  "ETIMEDOUT",
  "ECONNRESET",
  "ECONNREFUSED",
  // Bare "temporarily unavailable" without a "service" prefix: the standalone
  // OpenRouter adapter uses this wording for a 402 carrying a valid Retry-After
  // header (in-flight spending budget), which is transient.
  "temporarily.?unavailable",
  // Separator-tolerant busy phrasings retained from the pre-alignment
  // classifier; upstream lists only "server_busy" and
  // "servers are currently busy".
  "server[ _-]?busy",
  "currently busy",
  // WebSocket transports can report close/error text instead of HTTP/fetch text.
  "websocket.?closed",
  "websocket.?error",
  // Codex's 60-minute WebSocket lifetime limit; retrying opens a fresh
  // connection (pi #12124; upstream since pi-ai 1.6.0).
  "websocket.?connection.?limit.?reached",
  // Premature stream endings from SDKs and transports (pi #4433, #3594).
  "ended without",
  "stream ended before message_stop",
  "stream ended before a terminal response event",
  "http2 request did not get a response",
  "provider finish_reason: error",
  "provider stopped with: error",
  // Gemini's transient MALFORMED_RESPONSE stop on native Google adapters.
  "provider stopped with: malformed_response",
  "returned an empty response",
  "stopped before completing the response",
  // Codex CLI mid-stream disconnect, relayed by proxies that wrap the Codex
  // CLI, e.g. "stream disconnected before completion: stream closed before
  // response.completed" (pi #11057).
  "stream disconnected before completion",
  // Gateway relaying a dropped upstream stream after output began, e.g.
  // "Claude Code's stream from Anthropic was cut short after the reply had
  // begun" (pi #11879; upstream since pi-ai 1.5.2).
  "cut short after the reply had begun",
  "ended the response before it was complete",
  "connection to the provider was reset",
  "reported a failure while generating the response",
  // Node ERR_HTTP2_STREAM_CANCEL: the HTTP/2 session died before the request
  // was sent, for example after the Bedrock SDK's session timeout (pi #10379).
  "pending stream has been canceled",
  // Provider-requested retry delay cap failures flow through the outer retry
  // policy so callers can surface or abort the backoff (pi #1123).
  "retry delay",
  // Explicit retry guidance emitted mid-stream by OpenAI Responses and Bedrock
  // stream exceptions (pi #6019).
  "you can retry your request",
  "try your request again",
  "please retry your request",
  "repeat the request later",
  // gRPC based providers (for example NVIDIA NIM).
  "ResourceExhausted",
  // Sign in with ChatGPT: usage or user data temporarily unavailable. Usage
  // failures can arrive mid-stream without an HTTP 503 in the message.
  "subscription_sharing_usage_unavailable",
  "subscription_sharing_user_unavailable",
];

const NON_RETRYABLE_LIMIT_RE = new RegExp(NON_RETRYABLE_LIMIT_PATTERNS.join("|"), "i");
const RETRYABLE_RE = new RegExp(RETRYABLE_PATTERNS.join("|"), "i");

/**
 * True when an error/message looks like a transient, retryable failure. Quota,
 * budget and billing exhaustion is never retryable, even when the same message
 * also carries a retryable-looking status such as 429.
 */
export function isRetryableMessage(msg: string | undefined): boolean {
  if (!msg) return false;
  if (NON_RETRYABLE_LIMIT_RE.test(msg)) return false;
  return RETRYABLE_RE.test(msg);
}

/**
 * Best-effort extraction of a Retry-After hint (in ms) from free-form provider
 * error text. Handles "retry after 3s", "retry-after: 12", "try again in 5
 * seconds" and explicit "500ms". Returns undefined when no numeric hint is
 * found, in which case callers fall back to jittered backoff.
 */
export function parseRetryAfterMs(msg: string | undefined): number | undefined {
  if (!msg) return undefined;
  const m =
    msg.match(/retry[\s-]?after[:\s]*?(\d+(?:\.\d+)?)\s*(ms|s|sec|secs|seconds)?/i) ??
    msg.match(/(?:try again|retry) in\s+(\d+(?:\.\d+)?)\s*(ms|s|sec|secs|seconds)?/i);
  if (!m) return undefined;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n)) return undefined;
  return /^ms$/i.test(m[2] ?? "") ? n : n * 1000;
}

/**
 * Run `fn` with `console.error` and `console.warn` selectively muzzled.
 *
 * Some dependencies (notably _Defuddle_) print unrecoverable internal errors
 * to `console.error` from inside their own try/catch, then return a degraded
 * result instead of throwing. The log, including the full captured stack, is
 * noise that reaches the user's terminal even though the caller handles the
 * degradation. Swallowing those logs during the call keeps the experience
 * clean.
 *
 * Defuddle also logs fully benign warnings via `console.warn` (for example
 * `'Failed to parse URL:'` when its metadata extractor joins duplicate
 * schema.org `url` values into an invalid composite). These carry the full
 * stack too and are pure noise: the caller recovers nothing because nothing
 * is wrong. They are muzzled through the separate `warn` channel.
 *
 * Only logs whose first argument matches one of the channel's tags are
 * swallowed (matched by identity against Defuddle's tags, so a plain string
 * like `'[pi-intelli-search]'` is never caught up). Everything else is passed
 * straight through to the real console method, so unrelated output during the
 * async scope is still surfaced. A shared dispatcher is restored after the
 * final active region exits, including when a region throws.
 *
 * Returns `{ value, muzzled, warned }`. `muzzled` is true when at least one
 * matching `console.error` log was swallowed, which lets the caller detect
 * the degraded path and route to its own fallback instead of consuming the
 * dependency's degraded output. `warned` is true when a matching
 * `console.warn` log was swallowed; it is informational only and must not
 * drive fallback behaviour, because the warn channel is benign.
 */
export { withMuzzledConsole } from "./console.js";

/**
 * Create a minimum-interval gate. Each call to the returned function resolves
 * no sooner than `minIntervalMs` after the previous call started, spacing out
 * otherwise-concurrent requests (e.g. the extract fan-out). `minIntervalMs <= 0`
 * makes the gate a no-op. The gate is abortable via the passed signal.
 */
export function createRateLimiter(minIntervalMs: number): (signal?: AbortSignal) => Promise<void> {
  let next = 0;
  return async (signal?: AbortSignal) => {
    if (minIntervalMs <= 0) return;
    const now = Date.now();
    const wait = Math.max(0, next - now);
    next = Math.max(now, next) + minIntervalMs;
    if (wait > 0) await sleep(wait, signal);
  };
}

/**
 * Extract source URLs from LLM-generated markdown text.
 *
 * Two-pass extraction:
 * 1. Markdown links: `[title](url)` — the canonical format the search prompt
 *    requests. Handles balanced single-level parentheses in URLs (Wikipedia
 *    disambiguation, MSDN parameterised paths).
 * 2. Bare URLs: `https?://...` standing outside markdown link syntax. These
 *    appear when the search model returns synthesised prose with inline URLs
 *    (for example, `**https://fal.ai/models/...**`) instead of markdown
 *    links. The second pass skips URLs already captured by pass 1.
 * 3. Protocol-less domains: `github.com/owner/repo` and similar source
 *    references. A degraded search response may omit `https://` despite the
 *    citation instruction; normalise only domain-shaped text, never prose.
 *
 * In all passes, URLs never contain whitespace, so a space ends the match.
 */
export interface SourceUrl {
  url: string;
  title: string;
  /** Set on protocol-less domain references (pass 3): a guess from prose,
   *  ranked after explicit links and harvested citations by mergeCitations(). */
  inferred?: true;
  /** Exact reference token before lowercase and IDN normalisation. */
  originalReference?: string;
}

export function extractSourceUrls(text: string): SourceUrl[] {
  const urls: SourceUrl[] = [];
  const seen = new Set<string>();

  // Pass 1: markdown links [title](url)
  const linkPattern = /\[([^\]]*)\]\((https?:\/\/(?:[^()\s]|\([^()\s]*\))*)\)/g;
  for (const m of text.matchAll(linkPattern)) {
    const url = m[2];
    if (!seen.has(url)) {
      seen.add(url);
      urls.push({ url, title: m[1] });
    }
  }

  // Pass 2: bare https?:// URLs that were not already inside a markdown link.
  // This catches URLs embedded in bold, italics, inline code, bullet lists,
  // or plain prose — formats common in degraded search responses where the
  // model synthesises an answer without markdown citations.
  //
  // The regex matches a protocol://host[/path[?query][#fragment]] sequence.
  // It stops at whitespace and common delimiters (backtick, double quote,
  // angle brackets, braces, asterisks, parentheses). Underscores are
  // allowed (common in URL paths like `/Foo_bar`).
  // Balanced paren groups in URLs (Wikipedia `/Foo_(disambiguation)`, MSDN
  // `...format(v=net-8.0)`) are matched via the explicit balanced-paren
  // alternative, not via the general character class.
  const barePattern = /(https?:\/\/(?:[^\s<>"{}*()|\\^`\[\]]|\([^()\s]*\))+)/g;
  for (const m of text.matchAll(barePattern)) {
    // Strip trailing punctuation that is not part of the URL: period, comma,
    // semicolon, colon, or exclamation mark.
    const url = m[1].replace(/[.,;:!]+$/, "");
    if (!seen.has(url)) {
      seen.add(url);
      // Derive a title from the URL: use the path's last segment (minus
      // extension), or the hostname as fallback.
      try {
        const u = new URL(url);
        const parts = u.pathname.split("/").filter(Boolean);
        const title =
          parts.length > 0 ? parts[parts.length - 1].replace(/\.[^.]+$/, "") : u.hostname;
        urls.push({ url, title });
      } catch {
        // Malformed URL that passed the regex: skip.
      }
    }
  }

  // Pass 3: protocol-less domain/path references. This recovers citations
  // such as `github.com/microsoft/TypeScript/releases` when a model omitted
  // https://. Require a real dotted hostname and reject text preceded by @
  // (email addresses) or :// (already handled by the absolute-URL pass).
  // Track absolute URL spans as well: an internal dotted token such as
  // `net-8.0` in a query parameter must not become a second source.
  const absoluteSpans: Array<{ start: number; end: number }> = [];
  const absoluteSpanPattern = /https?:\/\/\S+/g;
  for (const m of text.matchAll(absoluteSpanPattern)) {
    absoluteSpans.push({ start: m.index, end: m.index + m[0].length });
  }
  // The label of a Markdown link to an absolute URL is the link's text, not a
  // second reference: `[the README.md](https://github.com/...)` must not add
  // `https://readme.md`. The link target was already captured above.
  for (const m of text.matchAll(/\[([^\]\n]*)\]\(https?:\/\/[^\s)]*\)/g)) {
    absoluteSpans.push({ start: m.index + 1, end: m.index + 1 + m[1].length });
  }
  const domainPattern =
    /(?<!:\/\/)(?<![\p{L}\p{N}\p{M}@._-])((?:www\.)?(?:[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}-]{0,61}[\p{L}\p{N}\p{M}])?\.)+[\p{L}][\p{L}\p{N}\p{M}-]{1,62}(?::\d{1,5})?(?:(?:\/[^\s<>"{}*()|\\`\[\]]*|[?#][^\s<>"{}*()|\\`\[\]]*))?)/gu;
  for (const m of text.matchAll(domainPattern)) {
    if (absoluteSpans.some(({ start, end }) => m.index >= start && m.index < end)) continue;
    // Never recover an ASCII-looking suffix from a larger Unicode token, or
    // truncate an unsupported port or hyphenated suffix. A complete Unicode
    // hostname is instead normalised to its ASCII form below.
    const before = text.slice(Math.max(0, m.index - 2), m.index);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 2);
    if (/[\p{L}\p{N}\p{M}]$/u.test(before) || /^[\p{L}\p{N}\p{M}-]|^:\S/u.test(after)) continue;
    const domainReference = m[1].replace(/[.,;:!]+$/, "");
    const suffixAt = domainReference.search(/[/?#]/);
    const authority = suffixAt === -1 ? domainReference : domainReference.slice(0, suffixAt);
    const suffix = suffixAt === -1 ? "" : domainReference.slice(suffixAt);
    const port = authority.match(/:\d+$/)?.[0] ?? "";
    const unicodeHost = authority.slice(0, authority.length - port.length);
    if (hasMixedProseLabels(unicodeHost)) continue;
    const asciiHost = domainToASCII(unicodeHost).toLowerCase();
    if (!asciiHost || !plausibleDomainReference(`${asciiHost}${suffix}`)) continue;
    const url = `https://${asciiHost}${port}${suffix}`;
    if (seen.has(url)) continue;
    try {
      const u = new URL(url);
      seen.add(url);
      const parts = u.pathname.split("/").filter(Boolean);
      const title = parts.length > 0 ? parts[parts.length - 1].replace(/\.[^.]+$/, "") : u.hostname;
      urls.push({ url, title, inferred: true, originalReference: domainReference });
    } catch {
      // Invalid ports and malformed domain-shaped matches never become sources.
    }
  }

  return urls;
}

/** Reject a label that mixes Latin with a non-Deseret script. This catches
 *  prose runs such as Cyrillic or Han text immediately followed by a domain,
 *  while retaining the explicitly required Deseret-plus-Latin keep row.
 *  Combining marks and numbers do not trigger the guard. */
function hasMixedProseLabels(host: string): boolean {
  return host.split(".").some((label) => {
    if (!/\p{Script=Latin}/u.test(label)) return false;
    return (label.match(/\p{L}/gu) ?? []).some(
      (letter) => !/\p{Script=Latin}/u.test(letter) && !/\p{Script=Deseret}/u.test(letter),
    );
  });
}

/**
 * Filter for protocol-less references found in prose. The ASCII-normalised
 * final label must be a delegated top-level domain, which rejects identifiers
 * such as `app.ini`, `robots.txt`, `Node.js` and `service.DISABLE`. Delegated
 * names that also look like files (`manage.py`, `README.md`, `main.js.map`)
 * remain candidates: the fetch stage classifies what they return and every
 * pass-3 candidate is labelled as inferred rather than cited.
 */
function plausibleDomainReference(reference: string): boolean {
  const suffixAt = reference.search(/[/?#]/);
  const host = suffixAt === -1 ? reference : reference.slice(0, suffixAt);
  const labels = host.toLowerCase().split(".");
  return TOP_LEVEL_DOMAINS.has(labels[labels.length - 1]);
}

/**
 * Infer source type from the first line of an LLM extraction.
 */
export function inferSourceType(line: string): string {
  const lower = line.toLowerCase();
  if (lower.includes("official doc")) return "official docs";
  if (lower.includes("api reference")) return "API reference";
  if (lower.includes("tutorial")) return "tutorial";
  if (lower.includes("blog")) return "blog post";
  if (lower.includes("forum") || lower.includes("stackoverflow")) return "forum";
  return "unknown";
}

/**
 * Infer how current a source appears from the first line of extraction.
 */
export function inferCurrentness(line: string): string {
  const lower = line.toLowerCase();
  if (lower.includes("current") || lower.includes("up to date")) return "current";
  if (lower.includes("outdated") || lower.includes("old")) return "possibly outdated";
  return "undated";
}

/**
 * Match a trailing "Sources" section: returns its start offset and text when
 * the heading is anchored at the end of `text` and its body contains a URL.
 * `stripTrailingSourcesSection()` cuts on this match; the Sources-list
 * numbering reads the same section for the model's own numbered entries, so
 * both share one recognition rule.
 */
export function matchTrailingSourcesSection(
  text: string,
): { start: number; section: string } | undefined {
  const trimmedEnd = text.replace(/[ \t]+$/g, "");
  const match = trimmedEnd.match(
    /\n[ \t]*(?:#{1,6}[ \t]*)?\*{0,2}Sources\*{0,2}[ \t]*:?[ \t]*\n[\s\S]*$/i,
  );
  if (!match) return undefined;
  if (!/https?:\/\/|\bwww\./.test(match[0])) return undefined;
  return { start: match.index ?? 0, section: match[0] };
}

/**
 * Strip a trailing "Sources" section from a search model's response.
 *
 * The search prompt asks for one so the links land in the text where
 * extractSourceUrls() can parse them. The pipeline extracts URLs itself
 * (text pass plus annotation harvesting) and builds its own canonical
 * source list, so the model's rendered section must not flow downstream:
 * intelli_search already prints its own Sources block, and the collation
 * input would otherwise carry a duplicate, differently-ordered list.
 *
 * Recognises a heading-like line containing only "Sources" (optionally a
 * markdown heading, bold markers, or a trailing colon) followed by the
 * section body, anchored at the end of the text. The section is only
 * removed when its body contains at least one URL, so prose that merely
 * mentions sources is never touched. Text with no such trailing section
 * returns unchanged.
 */
export function stripTrailingSourcesSection(text: string): string {
  const match = matchTrailingSourcesSection(text);
  if (!match) return text;
  const cut = text.slice(0, match.start).replace(/\s+$/g, "");
  return cut + "\n";
}

/**
 * Derive a display title from a URL: the path's last segment minus its
 * extension, or the hostname when the path is empty. Shared by bare-URL
 * extraction (extractSourceUrls pass 2) and the Sources-list label
 * sanitiser (safeLinkLabel).
 */
export function titleFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    return parts.length > 0 ? parts[parts.length - 1].replace(/\.[^.]+$/, "") : u.hostname;
  } catch {
    return url;
  }
}

function hostOf(url: string): string | undefined {
  try {
    return new URL(url).hostname;
  } catch {
    return undefined;
  }
}

/** A candidate link label is unsafe when it contains a bracket, newline or
 *  tab, or ends in a backslash (which would escape the closing bracket of
 *  `[label](url)` and break the link apart): embedded as link text it could
 *  close the link early, open another one (`](https://phish)` inside a
 *  provider-supplied title) or degrade the entry to literal text. A
 *  whitespace-only label is as good as empty: it renders as a blank
 *  link. */
function labelCandidateOk(label: string): boolean {
  return (
    label.length > 0 &&
    !/[\][\r\n\t]/.test(label) &&
    !label.endsWith("\\") &&
    label.trim().length > 0
  );
}

/**
 * A citation or link title safe to embed as Markdown link text: an unsafe or
 * empty candidate falls back to the URL-derived title, then the hostname,
 * then "source". The hostname itself is re-checked (an IPv6 literal carries
 * brackets), so the returned label always satisfies labelCandidateOk.
 * Numeric labels pass through unchanged; the caller decides whether a
 * number is acceptable there.
 */
export function safeLinkLabel(title: string | undefined, url: string): string {
  if (title !== undefined && labelCandidateOk(title)) return title;
  const derived = titleFromUrl(url);
  if (labelCandidateOk(derived)) return derived;
  const host = hostOf(url);
  return host !== undefined && labelCandidateOk(host) ? host : "source";
}

