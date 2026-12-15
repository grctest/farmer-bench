# Prompt: The grid-world-isolation farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: run-scoped grid worlds keyed by seed and field keep concurrent sessions' rasters and rollup caches isolated**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-realism.md#Grid truth` — raster truth lives in a run-scoped world, never in canonical farm state.
- `lat.md/spatial-realism.md#Parallel determinism and caching` — memoization must not change engine math or leak between runs.
- `lat.md/architecture.md#Run lifecycle` — where a session creates and disposes its world.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what run-scoped isolation is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Open two sessions with the same seed and field under `bun run farmbench smoke --seed 1`, mutate one session's raster and rollup cache, then read the other through `get_grid_status`; use `bun test tests/unit/parallel-rollup-cache.test.ts` and `bun scripts/bench/parallel-bench.ts` as probes. The audit is not about whether the farm is broadly profitable; it is about whether worlds and caches are genuinely isolated and observable per session.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see which world and rollup cache its session owns before it acts?
2. **World creation** — trace session setup; does each run get its own world via the factory rather than the module-global store?
3. **Key isolation** — do rasters key by `seed::fieldId` so equal seeds in different worlds cannot collide?
4. **Raster independence** — mutate session A's moisture; does session B's raster and checksum stay byte-identical?
5. **Cache independence** — warm a zone mean in A; does B compute its own value rather than hitting A's entry?
6. **Dirty signalling** — does a tick or zone commit bump only the owning world's cache version and clear its entries?
7. **Disposal** — drop one world and confirm the other still ticks without stale or shared state.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that isolation holds, or is it only asserted in tests?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a shared cache leaks memoized zone means between worlds. Specifically verify:

- `src/farmbench/engine/spatial/grid-tick.ts#createGridWorld` — does each world own its own `store` and `rollupCache` instead of the module-global default? Find its live caller.
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty` — does it bump the version and clear entries, and is the bump scoped to the passed-in cache?
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache` — is a fresh cache created per world, or is `globalRollupCache` reused across sessions?
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean` — is the cache key field/zone/layer/version only, with no world id; are there any live readers at all?
- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` — does a real tick call `markRollupDirty` on `world.rollupCache` rather than the global singleton?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- The `get_grid_status` tool (`src/farmbench/tools/registry/grid.ts`) and `src/farmbench/runner/session-commit.ts#sessionSpatialTelemetry` (`rollupCacheStats` in the status payload emitted by `src/farmbench/runner/dispatcher.ts`) must surface each session's checksum and cache version/bumps so cross-world leakage is observable in a seeded run.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit shard parity, worker pools or archive bundles except where world/cache isolation directly changes them. The lens is whether run-scoped worlds and caches are isolated and observable.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/13-grid-world-isolation-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
