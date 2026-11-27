# Prompt: The tool-result-truncation-auditability farmer

You are auditing FarmBench under **one narrow observability lens: an oversized tool read must be truncated into an auditable digest and preview that still preserves decision-critical fields**. The purpose is to find out whether a bounded payload hides a loss or exposes it in a way the agent can verify.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-internals.md#Turn transcripts` — how tool results are recorded and bounded.
- `lat.md/runner-internals.md#Observation and result caching` — cached reads and stale projections after truncation.
- `lat.md/providers.md#Fidelity and perturbation` — what the agent is allowed to see.
- `lat.md/providers.md#Prompt module` — how the bounded result enters the prompt.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what contract this audit is meant to hold.

## 2. Adopt the persona

Adopt the perspective of an agent whose field-zone read returns more data than the tool-result cap at a fixed seed (for example `--seed 1`): capture the bound payload, verify its digest against the original, and check whether the critical alerts and enabling tools survived. Do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see the result-size limit and the fact that a read was bounded before it relies on the data?.
2. **Conservative sizing** — does the estimator over-count before serialization so an under-cap estimate guarantees an under-cap payload?.
3. **Digest and preview** — does the truncated result carry `truncated`, `bytes`, `limit`, `digest`, `critical` and `preview`, and does the digest verify?.
4. **Critical survival** — do critical alerts, deadlines and enabling tools survive truncation and is the loss flagged?.
5. **Cache honesty** — do cached observations and read-only projections not reintroduce untruncated or stale data afterwards?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`, `src/farmbench/runner/dispatcher-transcript.ts#estimateJsonBytes` — that bounding is conservative and auditable.
- `src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES` — the published cap.
- `src/farmbench/engine/observe.ts#cachedObservation`, `src/farmbench/runner/observability.ts#applyAgentObservability` — that cached and observed views respect the bound.
- `src/farmbench/core/canonical.ts#canonicalHash` — that the digest is recomputable.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate or edit golden files to make a call succeed; the purpose is to confirm the contract holds. Report any silent success as a finding.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/observability/tool-result-truncation-auditability-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
