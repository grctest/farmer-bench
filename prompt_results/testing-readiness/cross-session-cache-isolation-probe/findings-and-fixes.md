# Findings and fixes

Ranked by severity. Counts: **Critical 0, High 0, Medium 1, Low 3.**

All findings are `source-verified`; no runtime probe was run.

---

## MED-1: `activeEquipmentView` is a module-global catalog view shared by every session

- Severity: Medium
- Evidence class: source-verified
- File/symbol:
  `src/farmbench/engine/machinery-system.ts:129-141` (global + setter),
  `:264` (`createMachinerySystem` writes it at construction),
  `:896-917` (fuel accounting reads `input.equipment ?? activeEquipmentView`)
- Why: the machinery system publishes its catalog equipment view into one mutable module variable so an earlier tick system (fuel/cost posting, which has no catalog of its own) can read the same burn rates. Every `createMachinerySystem` call overwrites it. Two sessions in one process built from different catalogs (tests, a replay beside a live session, any multi-catalog host) therefore read whichever view was installed last; the system-set cache (`facade.ts:42`, `319-329`) means the overwrite happens exactly when the catalog differs - the case that matters.
- Exact fix: thread the equipment view through the tick context (`TickSystemContext` already carries `seed`; add the catalog-backed options there) or key a small cache by `catalog.hash` instead of a single global; alternatively pass `equipment` into the fuel-accounting call from the system that owns the catalog. Delete `registerEquipmentView`/`activeEquipmentView`.
- Positive regression scenario: build session A from catalog A, then session B from catalog B, interleave ticks; A's fuel burn uses A's `fuel_l_per_hour`, B's uses B's.
- Negative regression scenario: two sessions on the same catalog produce identical hashes to a single-session run.

---

## LOW-1: The legacy module-global grid store is shared by every world-less direct call

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts:280` (`lastStats`), `:321` (`gridStore`), `:324-329` (`resolveStore`), `resetGridTickStore:344-354`
- Why: sessions always pass their own `GridWorld`, but any direct engine call that omits a world shares one process-wide raster store keyed only by `${seed}::${fieldId}` (`storeKey:365-367`). Two direct runs with the same seed but different catalog/soil geometry would reuse each other's `FieldGrid`, and `lastGridTickStats()` without a world reports the last caller's stats. The source comment itself calls this a legacy default.
- Exact fix: remove the implicit default (require a `GridWorld`), or key the default store by seed *and* catalog/soil identity and reset it between runs.
- Positive regression scenario: two direct runs with the same seed and different soil produce independent grids.
- Negative regression scenario: an unchanged single direct run behaves as before.

---

## LOW-2: The live roll-up cache registry is never pruned and invalidates every session

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/spatial/parallel/rollup-cache.ts:49-54` (`liveCaches`), `:71-78` (`liveRollupCaches`), `:223-229` (`notifyZoneCommits`), `:57-77` (`createRollupCache`)
- Why: every created cache pushes a `WeakRef` and nothing ever removes dead ones, so the array grows for the process lifetime. `notifyZoneCommits` (called on every zone commit, `scheduler/index.ts:1169`) bumps the dirty version of every live cache - including other sessions' - forcing redundant recomputation. Correctness is untouched (the values recompute identically), but the cost is cross-session.
- Exact fix: compact `liveCaches` while iterating (drop refs whose `deref()` is undefined) and pass the committing session's cache/world to `notifyZoneCommits` instead of invalidating all.
- Positive regression scenario: create and drop many worlds; the registry length stays bounded and another session's cache version does not move.
- Negative regression scenario: a zone commit still invalidates the committing session's own means.

---

## LOW-3: `lensSeedProfitability` caches promises forever, including rejections

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/scenario-library.ts:849-865`
- Why: a module-level `Map<string, Promise<boolean>>` memoizes the result of a scripted year per seed with no bound and no eviction. Because the *promise* is cached, a transient failure (rejected promise) is replayed to every later caller and session for the same seed, and fulfilled entries accumulate for the process lifetime.
- Exact fix: cache only fulfilled values and `delete` the entry on rejection; bound the map or key it by a run identity.
- Positive regression scenario: a failed lens run is retried on the next call instead of returning the cached rejection.
- Negative regression scenario: a successful lens run is still memoized and returns the same boolean.

## Notes (not counted)

- `uniformCache` / `prefixCache` (`core/rng.ts:126`, `174`) are bounded and fully seed-keyed; no action needed.
- `CANONICAL_STRING_CACHE` (`core/canonical.ts:16`) is identity-keyed; shared catalog objects are frozen, so a shared encoding is correct.
- `SYSTEM_SET_CACHE` (`facade.ts:42`) is correctly keyed; its only unsound element is the machinery global above.
