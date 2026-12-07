# Stage 6 - Dirty signalling

Does a tick or zone commit bump only the owning world's cache version and clear its entries?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | cache version/bumps via `get_grid_status` |
| Registration/availability | always |
| Handler | `markRollupDirty(cache, reason)` |
| Engine mutation | `cache.version += 1; cache.bumps += 1; cache.entries.clear()` |
| Scheduler/Night caller | tick: `grid-tick.ts:1269`; zone commit: `scheduler/index.ts:1096` |
| Persisted state/invariants | memo-only; engine state untouched |
| Observation/alert | tool exposes version/bumps; telemetry exposes all scopes |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty` (line 89), `#notifyZoneCommits` (line 196) |
| Evidence class | source-verified |

## Trace

A tick bumps exactly one cache: `markRollupDirty(options.world?.rollupCache ?? globalRollupCache, 'tick:<phase>:<day>')` (`grid-tick.ts:1269-1272`). `markRollupDirty` increments the passed cache's version and bumps, then clears only that cache's entries (`rollup-cache.ts:89-95`) - the bump is fully scoped to the passed-in cache. A zone commit is different: `notifyZoneCommits` bumps **every** live cache (see finding GWI-1), because the scheduler holds no session reference. This over-invalidates but cannot change values or hashes.

Result: **functional for ticks**; zone commits are conservatively over-broad (documented, Low finding).
