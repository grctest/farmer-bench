# Stage 4 — Grid state and rollup cache

Is the grid deep-copied rather than aliased, and is the rollup cache cleared on restore?

## Contract

`lat.md/engine-support.md#Zone commits and spatial health` and
`lat.md/runner-internals.md#Session snapshots and perturbation`: a snapshot captures a
deep-cloned grid store through `src/farmbench/runner/session-snapshot.ts#cloneGridStore`, and
restore clears the roll-up cache "so it cannot reference rasters from the rolled-back version".

## Source

- `src/farmbench/runner/session-snapshot.ts#cloneGridStore` (line 55) iterates the map and calls
  `cloneGridEntry`, which copies `field` with `structuredClone`, builds a fresh `DirtyChunks`
  from `dirty.snapshot()`, slices `thermalUnweighted`/`thermalCount`, and clones `zoneIndexCache`.
- `restoreSessionMutable` clears `session.gridWorld.store`, inserts the snapshot entries, and
  clears `session.gridWorld.rollupCache.entries`.

## Fixed-seed probe (`probes/probe-rollback.seed1.out`, `runtime-probed`)

| Check | Observed |
|---|---|
| Snapshot grid entry distinct from live before restore | `snapshotGridCloneDistinct:true`, `gridFieldArraysDistinct:true` |
| Grid bytes restored after a batch | `gridChecksumMatchesPreBatch:true` — checksum `b657016d` |
| Dirty chunk bitsets restored | `gridDirtyRestored:true` |
| Rollup cache entries cleared on restore | `rollupEntriesBeforeBatch:2` → `rollupEntriesAfterRestore:0` |
| Restored live entry aliases snapshot entry | `liveEntryAliasesSnapshotEntry:true` |
| Mutating live after restore mutates snapshot | `mutatedSnapshotAfterLiveChange:true` |
| Second restore after an advancing `end_phase` restores grid | **false** — `gridChecksumRestored:false` |

## What works

- `cloneGridStore` is a real deep copy: field typed arrays, dirty bitset, thermal fallbacks and
  zone index cache are all duplicated. A snapshot taken *before* any restore is safe to keep.
- `restoreSessionMutable` restores the grid checksum exactly on a first restore and empties the
  roll-up cache so no cached zone/field means are served from the rolled-back raster.

## What is broken or missing

1. **Restore re-aliases the snapshot's grid** — `restoreSessionMutable` inserts
   `snapshot.gridStore` entries into `session.gridWorld.store` without cloning. The live store
   and the snapshot now share the same `GridFieldEntry` objects, so any subsequent tick mutates
   the snapshot. Probe: after an `end_phase` following a restore, restoring the same snapshot
   again leaves the grid at the advanced checksum (`gridChecksumRestored:false`).
2. **Roll-up cache is only partially reset** — `session.gridWorld.rollupCache.entries.clear()`
   does not restore or bump `version`, `hits`, `misses`, `bumps`, `lastBumpReason` or
   `staleEntries`. `rollupCacheStats` can therefore show stale-generation entries computed from
   the rolled-back rasters, and the cache version can be ahead of the restored raster version.
   (Probe: before/after version both `1`, so the version was not rolled back either.)
3. **`gridWorld.lastStats` is not snapshotted**, so per-field tick diagnostics can describe
   work from the discarded batch. Diagnostics only, but inconsistent with "every mutable seam".

## Fix

- In `restoreSessionMutable`, insert `cloneGridEntry(value)` (export the helper) instead of
  `value`, so the snapshot stays immutable.
- Add rollup invalidation on restore: either snapshot `{version, staleEntries}` and restore them,
  or call `markRollupDirty(session.gridWorld.rollupCache, 'restore')` after clearing entries so
  the version advances past anything the failed batch computed.
- Add `lastStats: session.gridWorld.lastStats` to `SessionMutableSnapshot` and restore it (or
  explicitly document diagnostics as excluded).

