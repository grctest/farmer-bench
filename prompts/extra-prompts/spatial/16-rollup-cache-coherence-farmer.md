# Prompt: The rollup-cache-coherence farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: zone rollup means are invalidated on every dirty tick so cell changes reach field quality and NAV**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/engine-support.md#Zones and spatial readers` — how zone readers and field quality consume rollup means.
- `lat.md/spatial-internals.md#Cell kernels` — how the Night close produces the per-cell quality that rollups aggregate.
- `lat.md/spatial-realism.md#Parallel determinism and caching` — dirty-version invalidation must never change engine math.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what cache coherence is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Warm a zone mean with `get_field_status`, then force a cell quality change through a tick and re-read under `bun run farmbench smoke --seed 1`; use `bun test tests/unit/parallel-rollup-cache.test.ts` and `bun scripts/bench/parallel-bench.ts` as probes. The audit is not about whether the farm is broadly profitable; it is about whether a stale memoized mean can mask a real quality change in the agent's view and NAV.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see zone means, cache version and field quality before it acts?
2. **Warm the cache** — read a zone mean through the cached entry point; does it miss once and then hit at the current version?
3. **Dirty tick** — force a cell quality change and a real tick; does the cache version bump and old entries clear?
4. **Re-read** — does the next read recompute the changed zone mean instead of returning the stale value?
5. **Field quality** — does the changed zone mean flow into the acres-weighted field rollup?
6. **NAV** — does field quality reach scoring so the quality change is visible in NAV, not only in `data`?
7. **Live callers** — do readers use the cached entry point, or do they bypass it and read `qDayRollup`/`zoneMean` directly?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that coherence holds, or is the memo never consulted?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a memoized mean survives a dirty tick and masks a quality change. Specifically verify:

- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty` — does every dirty tick bump the version and clear entries? Find all live callers.
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache` — is the cache per run, and does its version start at 0 with empty entries?
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean` — is the cache key version-scoped, and do any live readers actually call it?
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup` — does the settled zone/field quality come from this live aggregate, and does a quality change move its result?
- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` — does a real tick call `markRollupDirty` on the world cache before recomputing `qDayRollup`?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- The `get_field_status` tool (`src/farmbench/tools/registry/observability.ts`) and `src/farmbench/runner/session-commit.ts#sessionSpatialTelemetry` (`rollupCacheStats` in the status payload emitted by `src/farmbench/runner/dispatcher.ts`) must surface zone means, cache version/bumps and field quality to the agent before `end_phase` — otherwise a stale mean is invisible in a seeded run.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit sharded parity, marketing or herd valuation except where rollup coherence directly changes them. The lens is whether cache invalidation keeps field quality and NAV honest and observable.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/16-rollup-cache-coherence-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
