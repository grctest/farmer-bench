# Stage 4 — Grid and rollup-cache restoration

**Question:** is the grid deep-copied rather than aliased, and is the rollup cache
cleared on restore?

## Contract from the docs

- `lat.md/engine-support.md#Zone commits and spatial health`: zone completion
  commits work into state; `applyGridTickToState` advances the live grid and
  `qDayRollup` aggregates cell quality; the project memo cache is bumped on zone
  commits.
- `lat.md/spatial-realism.md#Parallel determinism and caching`: cache hits are
  memo-only and "cannot change engine math or hashes"; a version bump clears
  entries but never engine state.
- `lat.md/runner-internals.md#Session snapshots and perturbation`: the snapshot
  holds "a deep-cloned grid store (`cloneGridStore`)" and restore "clears the
  roll-up cache so it cannot reference rasters from the rolled-back version".

## What works

1. **The grid store is deep-cloned at capture.**
   `cloneGridEntry` (`src/farmbench/runner/session-snapshot.ts:38-52`):
   - `new DirtyChunks(entry.dirty.chunks)` + `dirty.restore(entry.dirty.snapshot())`
     clones the dirty bitset (`src/farmbench/engine/spatial/grid.ts:205-273`);
   - `structuredClone(entry.field)` clones every `Float32Array` layer,
     accumulator and the plain `GridRef` (`src/farmbench/engine/spatial/layers.ts:147-158`);
   - `thermalUnweighted.slice()` / `thermalCount.slice()` clone the thermal
     fallback arrays;
   - `zoneIndexCache` is `structuredClone`d when non-null.
2. **Restore replaces the store rather than merging.** `store.clear()` followed
   by re-inserting every snapshot entry (`session-snapshot.ts:141-144`) removes
   fields created during the failed batch.
3. **The rollup cache entry map is cleared.** `session.gridWorld.rollupCache.entries.clear()`
   (`session-snapshot.ts:147`) matches `RollupCache.entries`
   (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:23-32`) and the
   invalidation policy of `markRollupDirty` (`79-85`). No memo can survive with a
   raster generation from before the rollback.

## What is broken or missing

### 4.1 Pending zone-commit raster deltas are global and are not rolled back (CR-1)

Zone commits do not write rasters directly; they queue a delta that the field's
next grid tick drains:

- `writeZonePlots` (`src/farmbench/engine/crop-zone-commit.ts:1608-1634`) calls
  `queueZoneRasterDeltas` (`1565-1605`), which calls
  `queueZoneCommitDelta(delta)` **with no scope** at `1590` and `1599`;
- `queueZoneCommitDelta(delta, scope?)` (`src/farmbench/engine/spatial/grid-tick.ts:444-467`)
  stores into the module-global `pendingZoneCommitDeltas` map when no scope is
  given (`414`, `425-441`);
- every grid tick drains that global map by **field id only**:
  `drainZoneCommitDeltas(field.id, options.world, seed)`
  (`src/farmbench/engine/spatial/grid-tick.ts:470-490`, called at `1697` and `1818`),
  then applies it to the ticking field's rasters
  (`applyZoneCommitDeltas`, `506-511`).

Consequences:

- With two attempts in one process (`orchestrateSeason` runs workers concurrently,
  `src/farmbench/season/orchestration.ts:386-462`; `MAX_PARALLEL_RUNS_CAP` is 32,
  `src/farmbench/runner/limits.ts:32`), attempt B's grid tick can consume
  attempt A's queued delta for the same canonical field id (`F-001`, see
  `src/farmbench/engine/scenario.ts:708`). The result depends on interleaving, so
  identical seeds can diverge.
- A delta left over at the end of a failed/terminated run is applied to the next
  run in the same process.
- `restoreSessionMutable` restores `gridWorld.store` but never clears these
  pending maps, so a rolled-back zone commit still lands on the next tick.
- `pendingZoneCommitDeltasBySeed` (`grid-tick.ts:419-422`) has no producer in
  `src/`; the scoping API exists but production never uses it.

### 4.2 Rollup-cache bookkeeping is not restored

Only `entries` is cleared. `version`, `hits`, `misses`, `bumps` and
`lastBumpReason` (`rollup-cache.ts:23-32`) keep post-batch values, and
`sessionSpatialTelemetry` (`src/farmbench/runner/session-commit.ts:42-52`) publishes
them. After a rollback the telemetry describes a cache generation that no longer
exists. The math stays correct because entries are empty; this is evidence
hygiene, not a hash risk.

### 4.3 `gridWorld.lastStats` survives

`GridWorld.lastStats` (`src/farmbench/engine/spatial/grid-tick.ts:344-345`) is
replaced at the end of a tick and is not captured or restored. Diagnostics after a
rollback can report the failed batch's per-field stats.

### 4.4 Some entry fields are shared by reference

`cloneGridEntry` spreads `...entry` and only overrides the fields above.
`lastDayClose` (with its `sampledCells` array and `byZone` records) and
`lastNightClosed` are copied by reference (`grid-tick.ts:172-197`). Today both are
replaced wholesale and never mutated (`grid-tick.ts:1727-1731`, `2022`), so the
alias is harmless; a future in-place edit would silently taint the snapshot.
`zoneIndexCacheKey` is a string and `lodWarned` a boolean, so those are values.

### 4.5 Restored entries are the snapshot's objects

`restoreSessionMutable` inserts `snapshot.gridStore` entries themselves
(`session-snapshot.ts:142-144`). Grid entries are mutated in place by the tick
(typed array writes, `entry.checksum = ...`, `entry.lastDayClose = ...`), so after
the first post-restore tick the snapshot no longer represents the pre-batch state.
That is fine for a one-shot rollback but is undocumented and untested.

### 4.6 No checksum gate after restore

`gridLiveChecksum` (`src/farmbench/engine/spatial/grid-tick.ts:295`) exists and is
exactly the cheap live-bytes digest an operator uses to compare sessions, but the
snapshot does not capture it and restore does not verify it. The invariant hub
(`src/farmbench/engine/state/invariants.ts:15`) validates `FarmState` only; the
`GridWorld` is outside it, so nothing would catch a corrupted or mis-sized
restored entry before the next kernel slice reads it.

## How to fix

1. Thread the session scope into the producer:
   `writeZonePlots(..., { gridWorld })` → `queueZoneCommitDelta(delta, gridWorld)`
   for both soil and spray deltas; derive the world from the tool context
   (`src/farmbench/runner/dispatcher.ts:1537-1554` already passes
   `gridWorld`). Delete `pendingZoneCommitDeltasBySeed` or give it a producer.
2. Export `clearPendingZoneCommitDeltas(world)` and call it from
   `restoreSessionMutable` after the store swap.
3. Reset `lastStats` and bump/reset rollup counters in restore
   (`markRollupDirty(cache, 'session-restore')` is the existing primitive).
4. Deep-clone or freeze `lastDayClose`/`lastNightClosed` in `cloneGridEntry`.
5. Capture `gridLiveChecksum(session.gridWorld)` in the snapshot and assert it
   after restore; on mismatch throw a typed error before assigning the store.
6. Document that a snapshot is single-use, or clone entries on restore.
