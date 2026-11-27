# Stage 6 — Dirty signalling

## Question

Does a tick or zone commit bump only the owning world's cache version and clear its entries?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 15) says rasters advance "in dirty chunks"; `lat.md/spatial-realism.md#Parallel determinism and caching` (line 23) says `markRollupDirty` invalidates memoized means without changing math. The audit stage requires the bump to be scoped to the owning world and its entries cleared.

## What works

- **Grid ticks are correctly owner-scoped.** `grid-tick.ts#updateDirtyChunks:529-532` calls `markRollupDirty(input.world?.rollupCache ?? globalRollupCache, 'grid-tick:'+fieldId)`. With a session world, this is the session's cache. Probe: one `end_phase` on A moved A's bumps 1→2, cleared A's entries to 0, and set `lastBumpReason:'grid-tick:F-001'`; B's bumps stayed 1, global stayed 0. `onlyOwnerBumped:true`.
- **`markRollupDirty` itself is exact and scoped.** `rollup-cache.ts#markRollupDirty:69-75` increments `version` and `bumps`, sets `lastBumpReason`, and calls `cache.entries.clear()` on the passed-in cache only. It does not touch `globalRollupCache` unless that exact object is passed.
- Across a full season the owner-scoped tick bump is the *only* live invalidation: session bumps 1095 with `lastBumpReason:'grid-tick:F-001'`, while global stayed at 0 (`season-probe.ts`). `bun test tests/unit/parallel-rollup-cache.test.ts` passes the bump/recompute assertions.

## What is broken or missing for an AI agent

- **Zone commits bump the wrong cache.** The only scheduler-side hook is `rollup-cache.ts#notifyZoneCommits:168-172`, which calls `markRollupDirty(globalRollupCache, 'zone-commits:'+n)`; its live caller is `src/farmbench/engine/scheduler/index.ts#runScheduler:484` after `applyZoneDECommit`. That cache is not the one the session reads through. In the `stale-zone-commit-probe.ts` run: after warming A at version 1, mutating a raster cell, and calling `notifyZoneCommits(1)`, the session version stayed 1 and its single entry was kept; global version went 0→1; the next `get_grid_status` was a **cache hit** returning `Z-01` mean `139.350` while cell 0 was `640.859`. The documented "zone commit clears its entries" contract is violated for run-scoped worlds (F2).
- **Two divergent invalidation paths coexist** in the same module: grid tick uses `input.world?.rollupCache`, scheduler uses the singleton. An agent reading `get_grid_status` after a zone commit cannot tell that the value is stale; no version/bump is surfaced (F4).
- **Stale source comments mislead maintainers:** `grid-tick.ts:40-41` still says dirty writes "bump the global roll-up cache", and `rollup-cache.ts:15-18` describes only the scheduler/global hookup. Both contradict the live world-scoped tick path (F7).

## Fix

1. Give `createSchedulerSystem` a `rollupCache`/`GridWorld` option and change `scheduler/index.ts:484` to `markRollupDirty(world.rollupCache, 'zone-commits:'+n)` (or `notifyZoneCommits(n, world)`), threading `session.gridWorld` from `dispatcher.ts#createSession:405`.
2. Delete or deprecate `notifyZoneCommits`'s global-only signature; keep `globalRollupCache` only for tests/direct calls.
3. Fix the comments at `grid-tick.ts:40-41` and `rollup-cache.ts:15-18`, and add a regression test that a zone commit bumps the session cache and clears its entries.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:529-532`, `#applyGridTickToState:673-828`; `src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty:69-75`, `#notifyZoneCommits:168-172`, `#globalRollupCache:161`; `src/farmbench/engine/scheduler/index.ts:472-484`; `src/farmbench/tools/registry/observability.ts:433`; `isolation-probe.ts` field `dirtySignalling`; `stale-zone-commit-probe.ts` field `staleZoneCommitProbe`.
