# Prompt: The realism-performance-parity-gate farmer

You are auditing FarmBench under **one narrow validity lens: enabling realism must stay inside published performance budgets without changing `standard` run hashes**. The purpose is to find out whether a budget was met by dropping a constraint instead of by a genuine optimization.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity.md#Calibration and performance` — the published performance budgets.
- `lat.md/validity.md#Performance profile evidence` — what a profile must record to be comparable.
- `lat.md/engine-support.md#Zones and spatial readers` — the realism-heavy labelled cases.
- `lat.md/runner-internals.md#Concurrency and commit helpers` — sharded versus inline night-close.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what contract this audit is meant to hold.

## 2. Adopt the persona

Adopt the perspective of an auditor comparing `standard` and `realism_v1` at a fixed seed (for example `--seed 1`): measure the grid night-close under both worker settings, compare hashes and NAV, and inspect the profile artifact for a missing or invented label. Do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Ruleset parity** — does enabling zones and grid leave the canonical hash and opening/final NAV unchanged for `standard`?.
2. **Sharded versus inline** — do the `workers: 0` fallback and `workers: 1` sorted-merge path produce bit-identical state?.
3. **Budget coverage** — do the performance budgets and p95 baselines cover the realism-heavy labelled cases, with unlabelled cases skipped rather than invented?.
4. **Regression detection** — does a budget or profile comparison actually flag a regression when realism domains activate?.
5. **Evidence** — does the profile artifact carry platform/CPU metadata and a before/after p95 with a hash-parity proof?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS`, `src/farmbench/validity/performance.ts#measureBudget`, `src/farmbench/validity/performance.ts#checkBudget` — the budget authorities.
- `src/farmbench/validity/performance.ts#runPerformanceProfile`, `src/farmbench/validity/performance.ts#comparePerformanceProfile` — the measurement and comparison path.
- `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline` — the optimized path that must stay equivalent.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate or edit golden files to make a call succeed; the purpose is to confirm the contract holds. Report any silent success as a finding.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/realism-performance-parity-gate-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
