# Stage 5 — Grid snapshots

## Documented contract

`lat.md/persistence-formats.md#Grid snapshots` says `persistGridSnapshots` writes `grid-chunk-delta-v1` records keyed to the newest snapshot with a SHA-256 `record_hash`; `readLatestGridSnapshots` rejects a hash mismatch with `PersistedDataError`; `restoreGridSnapshotsForReplay` rebuilds rasters and returns `gridLiveChecksum`; `getGridStatus` exposes dirty chunk ids without decoding; a run with no grid rows returns an empty array.

## What works

- `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots`, `readLatestGridSnapshots`, `restoreGridSnapshotsForReplay`, `getGridStatus` (alias `gridSnapshotStatus`), `assertRestoredGridChecksum`, `gridSnapshotDeltaStats` exist and are called by the run store (`writeSnapshotImpl`/`commitPhase`).
- The run-store test `persists and restores grid snapshots with realism state` passed in `tests/unit/persistence/run-store.test.ts`.
- `getGridStatus` reports dirty chunk ids without decoding; layer names are sorted before hashing.

## Broken or missing

- No defect found.

## Fix

- None required.
