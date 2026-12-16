# Stage 6 — Dirty signalling

Question: does a tick or zone commit bump only the owning world's cache version and clear its entries?

## What works

- **source-verified** `markRollupDirty(cache, reason)` bumps only the passed cache's `version`/`bumps` and clears its entries (`rollup-cache.ts:79-85`).
- **source-verified** `applyGridTickToState` bumps `options.world?.rollupCache ?? globalRollupCache` at tick end with reason `tick:<phase>:<day>` (`grid-tick.ts:1755-1763`), i.e. the session's own cache when a world is supplied.

## Gaps

- **Zone commits bump every live cache.** `notifyZoneCommits(committedZoneCount)` iterates `liveRollupCaches()` and calls `markRollupDirty` on each (`rollup-cache.ts:210-214`), because the scheduler holds no session reference. Session B's cache version therefore changes because session A committed a zone - an observable cross-session interaction, though it only causes recomputation, never wrong values.
- `liveCaches` accumulates WeakRefs and is never pruned, so the registry grows with every cache ever created.

## Fix

- Pass the owning world's cache (or a world id) into `notifyZoneCommits` from the scheduler context, and prune dead WeakRefs in `liveRollupCaches`.
