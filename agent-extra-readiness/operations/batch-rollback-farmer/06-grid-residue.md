# Stage 6 — Grid residue

## Question

Is the deep-cloned grid raster restored with no mutated cells surviving?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid snapshots:25-28` says grid state is persisted beside farm state so replay can restore rasters exactly, naming `snapshotFieldGrid`/`restoreFieldGrid`. `lat.md/runner-internals.md#Concurrency and commit helpers:49-53` names `snapshotSessionGrid` as the live-grid capture used at phase commits. `lat.md/runner-internals.md#Session snapshots and perturbation:33-35` says batch rollback snapshots every mutable seam — which includes the run-scoped grid store.

## What works

- The raster round-trip is complete for `GridFieldEntry` (`grid-tick.ts:125-144`): `cloneGridEntry` (`session-snapshot.ts:38-52`) copies `field` and `zoneIndexCache` with `structuredClone`, preserves the `DirtyChunks` prototype via `new DirtyChunks(...)` + `restore(snapshot())`, slices `thermalUnweighted`/`thermalCount`, and spreads the mutable scalars (`checksum`, `lodWarned`, `lastNightClosed`, `zoneIndexCacheKey`). A direct corruption of all four surfaces was restored: digest `e3bb0fda…` → `efecf551…` (corrupt) → `e3bb0fda…` (restored), `checksumRestored: "72709aeb"`, `lodWarnedRestored: false`, `thermalRestored: 3` (`probe-09-full.ts`).
- In a realism `--seed 1` session, `advance_one_day` populates `gridWorld.store` (size 0→1) and changes the raster digest `003f5f0c…`→`e3bb0fda…` (`probe-09-explore.ts`, `probe-09-grid.ts`). A batched `advance_one_day` followed by a failing call restored both the full-state hash and the grid digest to their pre-batch values (`e3bb0fda…` → `e3bb0fda…`, clock ticks 4→4; `probe-09-rollback.ts` scenario 2).
- `restoreSessionMutable` clears `rollupCache.entries` so per-zone means computed during the failed batch are recomputed from the restored raster (`session-snapshot.ts:134-136`).
- Persisted grid snapshots follow a separate, working path: `snapshotSessionGrid` (`session-commit.ts:21-36`) is called at phase commit (`:79`) and season resume (`season/attempt.ts:624,684`), and the persistence probe showed checkpoint/snapshot counts unchanged after rollback.

## What is broken or missing for an AI agent

- No tool exposes `GridTickSnapshot` (`grid-tick.ts#GridTickSnapshot:902-905` = chunks + dirty bits + checksum + thermal arrays). `snapshotSessionGrid` has no tool caller; `get_grid_status` (`observability.ts:458-546`) returns only grid geometry, `liveGrid.checksum`, moisture means, paged cells, and `dirtyZones`. An agent cannot verify dirty-bit or thermal-array restoration after a failed batch.
- The exposed checksum is a weak change signal: before, mid-batch (after a successful day advance), and after the failed batch it stayed `72709aeb` while the batch envelope reported day 3 and final state was day 2 (`probe-09-grid.ts` `intraBatchGrid`). A raster-level residue that changes dirty bits or thermal history but not moisture means/checksum would be invisible.
- The doc claim "snapshots every mutable seam" (`lat.md/runner-internals.md:33`) is not reconciled with the fact that the only tool path that mutates the raster inside a batch is a phase-advance tool (`advance_one_day`, `rest_until_fit`, or a final `end_phase`); no field-work tool takes `gridWorld` except the read-only `get_grid_status` (`tools/registry-types.ts:36`).

## Fix

1. Add a read-only `get_grid_snapshot` tool to `observabilityToolEntries` returning a bounded `GridTickSnapshot` projection (fieldId, checksum, chunk count, dirty-chunk ranges, thermal-array digest) with the same paging limit as `get_grid_status`.
2. Add `thermalDigest`/`dirtyChunkDigest` to `get_grid_status.liveGrid` so a checksum-only comparison cannot hide a thermal/dirty residue.
3. Document in `lat.md/spatial-realism.md#Grid snapshots` which grid seams the batch snapshot covers versus the persistence snapshot, and note that `advance_one_day`/`rest_until_fit` are the in-batch grid mutation paths.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#GridFieldEntry:125-144`, `#GridTickSnapshot:902-905`, `#snapshotFieldGrid:914-927`; `src/farmbench/runner/session-snapshot.ts#cloneGridEntry:38-52`, `#cloneGridStore:55-63`, `#restoreSessionMutable:130-136`; `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:21-36`; `src/farmbench/tools/registry/observability.ts#getGridStatus:458-546`; `--seed 1` probes `probe-09-grid.ts` (`gridMutationDirect`, `intraBatchGrid`) and `probe-09-full.ts` (`gridHelper`).
