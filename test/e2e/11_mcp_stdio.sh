#!/usr/bin/env bash
#
# test/e2e/11_mcp_stdio.sh — MCP stdio host smoke for the standalone package
#
# Verifies the built @curio-data/mcp-intelli-search executable as a Model
# Context Protocol server under pi's own native MCP client, in an isolated
# agent profile, WITHOUT loading the native pi-intelli-search extension.
# This exercises long-duration protocol calls, progress-tolerant request
# timeouts and graceful server shutdown through a real host.
#
# Usage:
#   ./test/e2e/11_mcp_stdio.sh
#
# Environment:
#   OPENROUTER_API_KEY   Required for both the standalone pipeline stages
#                        (passed to the server through mcp.json env) and,
#                        when the loop model is OpenRouter, the agent loop.
#   TEST_MODEL           Override the headless agent-loop model.
#
# Live provider quota is consumed (one single query and one two-entry batch,
# each query capped at one page). Keep pacing
# with other live scenarios; do not run it in a parallel burst.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

LOG_DIR="$PROJECT_DIR/.e2e-logs"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
LOG_FILE="$LOG_DIR/e2e-mcp-stdio-${TIMESTAMP}.log"
mkdir -p "$LOG_DIR"
exec > >(tee -a "$LOG_FILE") 2>&1
echo "📝 Log: $LOG_FILE"

# Read .env if it exists (gitignored): parsed, never executed, and only the
# documented keys (see test/e2e/env.sh). Other credentials kept there stay out.
# shellcheck source=test/e2e/env.sh
source "$SCRIPT_DIR/env.sh"
e2e_load_env "$PROJECT_DIR/.env" OPENROUTER_API_KEY TEST_MODEL \
  E2E_TIMEOUT_SECONDS E2E_RETRY_GAP_SECONDS E2E_GAP_SECONDS E2E_SCRIPT_TIMEOUT_SECONDS

E2E_TIMEOUT_SECONDS="${E2E_TIMEOUT_SECONDS:-600}"

# shellcheck source=/dev/null
source "$SCRIPT_DIR/lib.sh"

if [ -z "${OPENROUTER_API_KEY:-}" ]; then
  if [ -f "$HOME/.pi/agent/auth.json" ]; then
    OPENROUTER_API_KEY="$(jq -r '.openrouter.key // empty' "$HOME/.pi/agent/auth.json" 2>/dev/null || true)"
    if [ -n "$OPENROUTER_API_KEY" ]; then
      echo "🔑 Detected OPENROUTER_API_KEY from ~/.pi/agent/auth.json"
    fi
  fi
fi

if [ -z "${OPENROUTER_API_KEY:-}" ]; then
  echo "❌ OPENROUTER_API_KEY is not set."
  exit 1
fi

if ! command -v pi &>/dev/null; then
  echo "❌ pi is not installed"
  exit 1
fi

export OPENROUTER_API_KEY
e2e_setup_loop_model || exit 1

# ── Build the standalone artifact ──────────────────────────────────
if [[ "${E2E_SKIP_BUILD:-0}" == "1" ]]; then
  echo "🔨 Using the prebuilt @curio-data/mcp-intelli-search artifact"
else
  echo "🔨 Building @curio-data/mcp-intelli-search"
  npm run build:mcp --prefix "$PROJECT_DIR" >/dev/null 2>&1 || {
    echo "❌ npm run build:mcp failed"
    exit 1
  }
fi
MCP_CLI="$PROJECT_DIR/packages/mcp/dist/cli.js"
if [ ! -f "$MCP_CLI" ]; then
  echo "❌ Missing built server: $MCP_CLI"
  exit 1
fi

# ── Create isolated agent directory and workspace ──────────────────
ISOLATED_AGENT_DIR="$(mktemp -d -t pi-e2e-mcp-agent-XXXXXX)"
E2E_CWD="$(mktemp -d -t pi-e2e-mcp-cwd-XXXXXX)"
trap 'rm -rf "$ISOLATED_AGENT_DIR" "$E2E_CWD"' EXIT
WORKSPACE="$E2E_CWD/workspace"
mkdir -p "$ISOLATED_AGENT_DIR/sessions" "$WORKSPACE"

echo "🔒 Isolated agent dir: $ISOLATED_AGENT_DIR"
echo "📂 Isolated working directory: $E2E_CWD"

e2e_write_auth "$ISOLATED_AGENT_DIR"

# settings.json: loop model only. No pi-intelli-search namespace and no
# extension; every research call must go through the MCP server.
cat > "$ISOLATED_AGENT_DIR/settings.json" <<EOF
{
  "defaultProvider": "$E2E_LOOP_PROVIDER",
  "defaultModel": "$E2E_LOOP_MODEL"
}
EOF

cat > "$ISOLATED_AGENT_DIR/models.json" <<'MEOF'
{"providers":{}}
MEOF

# Standalone server configuration: explicit workspace and provider.
cat > "$E2E_CWD/standalone-config.json" <<EOF
{
  "providers": {
    "openrouter": {
      "apiKeyEnv": "OPENROUTER_API_KEY"
    }
  },
  "models": {
    "search": {
      "provider": "openrouter",
      "model": "perplexity/sonar"
    },
    "extract": {
      "provider": "openrouter",
      "model": "minimax/minimax-m3"
    },
    "collate": {
      "provider": "openrouter",
      "model": "minimax/minimax-m3"
    }
  },
  "tuning": {
    "cacheDir": ".search"
  }
}
EOF

# mcp.json: register the standalone server with pi's native MCP client.
cat > "$ISOLATED_AGENT_DIR/mcp.json" <<EOF
{
  "\$schema": "https://pi.dev/schemas/mcp.schema.json",
  "mcpServers": {
    "intelli-search": {
      "command": "node",
      "args": [
        "$MCP_CLI",
        "--config",
        "$E2E_CWD/standalone-config.json",
        "--workspace",
        "$WORKSPACE"
      ],
      "env": {
        "OPENROUTER_API_KEY": "\${OPENROUTER_API_KEY}"
      },
      "timeout": 600,
      "exposure": "direct",
      "description": "Standalone intelli-search research server (Phase 4 smoke)"
    }
  }
}
EOF

echo "⚙️  Test loop model: $E2E_LOOP_PROVIDER/$E2E_LOOP_MODEL"
echo "🔌 MCP server: intelli-search (standalone dist, isolated profile)"
echo ""

# ── Validate the connection before spending inference quota ────────
echo "── pi mcp list ───────────────────────────────────────────────────"
if PI_CODING_AGENT_DIR="$ISOLATED_AGENT_DIR" pi mcp list; then
  echo "✅ pi connected to the standalone server"
else
  echo "❌ pi could not connect to the standalone server"
  exit 1
fi

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║  Running pi — print mode via native MCP client       ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""

PROMPT='Call the tool mcp__intelli_search__intelli_research with query "the current TypeScript release", maxUrls 1, domains ["typescriptlang.org"] and focusPrompt "the official release announcement, version number and release date". Then answer with the version and the source URL.'

run_pi() {
  local mode_args=()
  local trace_extension_args=()
  if [[ -n "${E2E_TRACE_DIR:-}" ]]; then mode_args=(--mode json); fi
  if [[ -n "${E2E_TRACE_EXTENSION_PATH:-}" ]]; then
    trace_extension_args=(-e "${E2E_TRACE_EXTENSION_PATH}")
  fi
  (
    cd "$E2E_CWD"
    # MCP support lives in pi's built-in extensions; --no-extensions would
    # disconnect the servers. The isolated profile installs no other
    # extensions, so the session still loads nothing but the MCP client and
    # the explicitly requested harness tracer.
    PI_CODING_AGENT_DIR="$ISOLATED_AGENT_DIR" \
      timeout --foreground "${E2E_TIMEOUT_SECONDS}s" pi \
        --no-skills --no-prompt-templates \
        --no-context-files --no-session \
        "${trace_extension_args[@]}" "${mode_args[@]}" \
        -p "$PROMPT" 2>&1
  )
}

OUTPUT=""
RAN=0
REF="$(mktemp)"
for ATTEMPT in 1 2 3; do
  # The fresh completed sidecar is the verdict regardless of exit code:
  # `Pi` 1.2.0 print mode exits 1 when the agent-loop summary is
  # truncated at the output token limit, even after a completed
  # research. The floor host (15_pi_floor.sh) predates that behaviour
  # and keeps its exit-0 gate. The predicate matches lib.sh exactly: a
  # completed outcome with successful fetch and collation, so a degraded
  # attempt still retries.
  OUTPUT="$(run_pi)" && ATTEMPT_EC=0 || ATTEMPT_EC=$?
  if [[ -n "${E2E_TRACE_DIR:-}" ]]; then
    mkdir -p "${E2E_TRACE_DIR}"
    printf '%s\n' "$OUTPUT" > "${E2E_TRACE_DIR}/mcp-attempt-${ATTEMPT}.jsonl"
    if [[ "${E2E_COMPACT_JSON_OUTPUT:-0}" == "1" ]]; then
      COMPACT="$(printf '%s\n' "$OUTPUT" | e2e_compact_json_output)"
      if [[ -n "${COMPACT}" ]]; then OUTPUT="${COMPACT}"; fi
    fi
  fi
  # Keep the accepted sidecar, rather than selecting another dated folder below.
  ACCEPTED_META=""
  for meta in "$WORKSPACE"/.search/*/meta.json; do
    [[ -f $meta && $meta -nt $REF ]] || continue
    if jq -e '.outcome == "completed" and .stages.fetch.succeeded > 0 and .stages.collate.summaryChars > 0' "$meta" >/dev/null; then
      ACCEPTED_META=$meta
      if jq -e '.adapter == "mcp" and .query == "the current TypeScript release"' "$meta" >/dev/null; then break; fi
    fi
  done
  if [[ -n "$ACCEPTED_META" ]]; then
    RAN=1
    if [[ "${ATTEMPT_EC}" -eq 124 ]]; then
      echo "   ⚠️  pi attempt ${ATTEMPT} TIMED OUT after ${E2E_TIMEOUT_SECONDS}s but wrote a fresh completed sidecar; research accepted, agent-loop timeout recorded" >&2
    elif [[ "${ATTEMPT_EC}" -ne 0 ]]; then
      echo "   ℹ️  pi attempt ${ATTEMPT} exited ${ATTEMPT_EC} but wrote a fresh completed sidecar; research accepted, nonzero agent-loop exit recorded" >&2
    fi
    break
  fi
  if [[ "${ATTEMPT_EC}" -eq 124 ]]; then
    echo "   ⚠️  pi attempt ${ATTEMPT}/3 TIMED OUT after ${E2E_TIMEOUT_SECONDS}s without a fresh completed sidecar" >&2
  else
    echo "   ⚠️  pi attempt ${ATTEMPT}/3 exited ${ATTEMPT_EC} without a fresh completed sidecar" >&2
  fi
  if [[ "${ATTEMPT}" -lt 3 ]]; then
    echo "   ⏳ retrying after ${E2E_RETRY_GAP_SECONDS:-5}s" >&2
    sleep "${E2E_RETRY_GAP_SECONDS:-5}"
  fi
done
rm -f "$REF"

if [[ "$RAN" -ne 1 ]]; then
  echo "❌ pi failed (no cache sidecar after retries)"
  echo "--- pi output ---"
  echo "$OUTPUT"
  echo "-----------------"
  exit 1
fi

echo "$OUTPUT"
echo ""
echo "── Verification ──────────────────────────────────────────────────"

ERRORS=0

if echo "$OUTPUT" | grep -qi "intelli_search\|intelli_research\|mcp__intelli"; then
  echo "✅ MCP tools were used by the host"
else
  echo "⚠️  No explicit MCP tool mention in output (cache artifacts are authoritative)"
fi

CACHE_DIR=${ACCEPTED_META%/meta.json}
if [ -n "$CACHE_DIR" ] && [ -f "$CACHE_DIR/report.md" ] && [ -f "$CACHE_DIR/meta.json" ]; then
  echo "✅ Standalone cache written: $CACHE_DIR"
else
  echo "❌ Missing standalone cache artifacts under $WORKSPACE/.search"
  ERRORS=1
fi

if [ -n "$CACHE_DIR" ] && jq -e '.adapter == "mcp" and .query == "the current TypeScript release"' "$ACCEPTED_META" >/dev/null 2>&1; then
  echo "✅ Telemetry sidecar records the mcp adapter identity"
else
  echo "❌ Accepted sidecar has the wrong query or adapter identity (no additional paid retry)"
  ERRORS=1
fi

if [ -n "$CACHE_DIR" ] && jq -e '.outcome == "completed"' "$CACHE_DIR/meta.json" >/dev/null 2>&1; then
  echo "✅ Research completed through the protocol connection"
else
  echo "❌ Research did not complete through the protocol connection"
  ERRORS=1
fi

if [ "$ERRORS" -eq 0 ]; then
  echo ""
  # shellcheck source=test/e2e/batch.sh
  source "$SCRIPT_DIR/batch.sh"
  e2e_batch independent mcp "$ISOLATED_AGENT_DIR" "$WORKSPACE" "$PROJECT_DIR"
  echo "🎉 MCP STDIO HOST SMOKE PASSED"
else
  echo ""
  echo "❌ MCP STDIO HOST SMOKE FAILED"
  exit 1
fi
