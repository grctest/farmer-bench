# Stage 7 - Disposal

Drop one world and confirm the other still ticks without stale or shared state.

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | n/a |
| Registration/availability | n/a |
| Handler | drop the `GridWorld` reference; `session-snapshot.ts:141-147` clears/restores on rollback |
| Engine mutation | none on dispose |
| Scheduler/Night caller | next tick resolves the surviving world |
| Persisted state/invariants | world is not persisted; snapshots are durable |
| Observation/alert | `liveRollupCaches` filters dead WeakRefs |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/grid-tick.ts#GridWorld` (line 289), `src/farmbench/runner/session-snapshot.ts:141` |
| Evidence class | source-verified |

## Trace

`GridWorld` is a plain object; dropping the reference lets GC reclaim its store and cache. The `liveCaches` registry holds only `WeakRef`s (`rollup-cache.ts:49`), so a dead world's cache is not kept alive and `liveRollupCaches` skips it. The surviving world's Map and cache are untouched, so it continues to tick. Rollback (`session-snapshot.ts`) restores the store contents and clears cache entries to avoid pre-rollback values.

Caveat: dead `WeakRef` wrappers themselves are never removed from `liveCaches` (Low finding GWI-2).

Result: **functional**.
