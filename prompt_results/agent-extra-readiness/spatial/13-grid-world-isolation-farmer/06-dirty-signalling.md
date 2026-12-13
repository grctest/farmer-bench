# Stage 6 — Dirty signalling

Question: does a tick or zone commit bump only the owning world's cache version and clear its entries?

## What the source shows

- `markRollupDirty(cache, reason)` bumps the **passed** cache only: `version += 1`, `bumps += 1`, `entries.clear()` (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:92-99`).
- Tick-end invalidation is world-scoped: `markRollupDirty(options.world?.rollupCache ?? globalRollupCache, ...)` (`src/farmbench/engine/spatial/grid-tick.ts:1351-1355`).
- Zone-commit invalidation is **not** world-scoped: `notifyZoneCommits(committedZones)` (`src/farmbench/engine/scheduler/index.ts:1169`) iterates every live cache in the module registry and marks each dirty (`rollup-cache.ts:223-231`, `liveRollupCaches` at `70-78`).
- So session A's zone commit bumps session B's cache version, increments B's `bumps` and clears B's warmed entries.

## Impact

No value can be stale or wrong (invalidation is conservative), but the isolation claim "bump only the owning world's cache" is false, cache telemetry in B is polluted by A, and B pays recompute costs caused by A. For a benchmark that reports `cache.bumps` to the agent, this is cross-run interference.

## Verdict

**FAIL for scoped invalidation.** Tick bumps are scoped; zone-commit bumps are broadcast.
