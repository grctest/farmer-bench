# Stage 3 — In-memory round-trip

Question: drive `restoreFieldGrid`; does it restore byte-identical rasters and reject a tampered checksum?

## Source evidence

`restoreFieldGrid(snapshot, seed, world?)` (`src/farmbench/engine/spatial/grid-tick.ts:1489-1530`):

- Calls `restoreGrid(snapshot)` (`src/farmbench/engine/spatial/io.ts#restoreGrid`), which:
  - rejects any non-version-1 record,
  - allocates fresh rasters with `allocFieldGrid` from the stored soil bounds and neutral defaults,
  - copies every array after validating its length equals the cell count,
  - restores `DirtyChunks`,
  - throws `RangeError` when the recomputed `checksumV2` (when present) or the legacy checksum differs.
- Restores `thermalUnweighted`/`thermalCount` from the record, defaulting to zero arrays for records that predate them, and throws if they are mis-sized.
- Reuses the existing entry's `lodWarning`/`lastNightClosed` when present (`lodWarned: existing?.lodWarned ?? true`), so a resumed run neither warns twice nor re-closes a day.
- Stores the entry under `seed::fieldId`.

Because `restoreGrid` compares the stored checksum against a recomputed digest, a tampered record throws instead of loading silently. `gridSnapshotChecksumV2` also folds weight arrays, `runningDayQ`, `qDay` and dirty bits (`lat.md/spatial-internals.md#Grid IO`), so non-raster corruption is detectable.

## What is missing

- There is no in-run caller that restores into an already-populated world for a *different* seed; `restoreFieldGrid` is called by the replay paths and by session creation with persisted records (`dispatcher.ts:411-413`).
- Round-trip equality is guaranteed by checksum, not by a byte-for-byte comparison of every layer in the code (the checksum is the proxy).

## Assessment

The round-trip is checksum-verified and rejects tampering. Correct by inspection; not probed.

Runtime behavior: **not re-probed**.
