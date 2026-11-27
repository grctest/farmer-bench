# Step 5 — Resource bounds

Every proposal is checked against an existing cap. No new uncontrolled cache or grid is introduced.

| Proposal | Existing bound used | Check |
|---|---|---|
| P-01 incremental canonical hash | `CANONICAL_STRING_CACHE` is a `WeakMap<object,string>` (`canonical.ts:16`), so entries die with their objects; no explicit numeric cap | Safe under GC, **but** correctness depends on immutable keys; blocked by OB-01 (`dispatcher.ts:362-373`). If restored, add a regression test for the mutation path. Do not create a second global string cache. |
| P-02 observation coverage | `OBSERVATION_CACHE` WeakMap + inner `Map` capped at 16 FIFO (`observe.ts:56-57,105-108`); `OBSERVATION_BODY_CACHE` WeakMap keyed by state (`prompt.ts:335,419-429`) | Routing `get_observation` through the same cache adds no new cache; it reuses the 16-entry bound. Transcript is bounded by `MAX_TRANSCRIPT_ENTRIES = 5_000` (`runner/limits.ts:19`, trimmed at `dispatcher-transcript.ts:105-109`). |
| P-03 bench gates | Frozen fixture path and `PERFORMANCE_BUDGETS` (`validity/performance.ts:33-48`) | Making gates fail closed reduces silent tolerance; no cache added. Requires committing one baseline fixture (reviewed, seed 1). |
| P-04 RNG nested prefix map + scratch | `MAX_PREFIX_CACHE_ENTRIES = 1024` FIFO (`rng.ts:129-130,165-169`) | Keep one **global** entry cap across all seed/stream maps, not 1024 per seed. Scratch must have an explicit growth cap (proposed 64 KiB) with per-draw fallback, so a long `phase` cannot grow memory without bound. |
| P-05 rollup compaction | `RollupCache.entries` cleared on every dirty bump (`rollup-cache.ts:89-95`, called at `grid-tick.ts:667-670`); grid world owned per session (`grid-tick.ts:252-262`) | Pruning the `WeakRef` registry (`:47-49,70-77`) makes its length O(live worlds). Nested identity entries must be dropped by the same `markRollupDirty` clear; no per-field unbounded map. |
| P-06 command digest reuse | Same WeakMap as P-01 | No new cache; reuse only the proven incremental hasher, with immutability precondition. |
| P-07 tick set checks | `SYSTEM_INDEX` module-level Map of 16 fixed entries (`tick.ts:26-43,61-63`) | Removing the per-tick `Set` reduces allocation; no new structure. |
| P-08 cached expected names | `SYSTEM_SET_CACHE_LIMIT = 16`, clear-on-overflow (`facade.ts:42,297-300`) | Storing one extra name array per cached set keeps the same 16-entry bound. |
| P-09 transcript revision key | Existing `OBSERVATION_CACHE` 16-entry cap (`observe.ts:57,105-108`) | A scalar revision replaces a large string; no new cache. Must change on every transcript content change. |

## Grid/LOD constraints (unchanged)

- `estimateGridMB` (`lod.ts:38-44`) and `decideLOD` (`:83-117`) keep the `1 → 5 → 10` ladder and
  `DEFAULT_MAX_GRID_MB = 256` (`:34`). `enforceLOD:69-80` still throws on a degraded decision
  without a warning (`lodBriefingWarning:57-59`). None of the proposals touch grid allocation or
  `cellM`.
- `hashCells` keeps one `DataView` per layer (`grid.ts:318-321`); `hashF32` keeps its single 4-byte
  scratch (`kernels.ts:78-80`). These are already within budget and are not changed.
- Retention limits (`persistence/run-store.ts#PROVIDER_TURN_RETENTION`, cited by
  `lat.md/design-decisions#Resource discipline`) are untouched.

## Memory-growth watch list for a later implementation

1. `rollup-cache.ts:49` `liveCaches` — grows one `WeakRef` per `createRollupCache()` and is never
   compacted (HP-05); prune on the next `liveRollupCaches()` call.
2. `rng.ts:149` prefix key strings — transient, but allocated per draw; nested map removes them.
3. `observe.ts:65-73` transcript key strings — bounded by 5,000 entries but rebuilt per read
   (HP-09); replace with a revision only if correctness is preserved.

## Non-regression requirement

No proposal may decrease a cache bound, remove a dirty invalidation, or skip an invariant scan in
order to gain speed. `lat.md/design-decisions#Comparability contracts` and
`lat.md/testing#Determinism and parallelism` remain the governing contracts.
