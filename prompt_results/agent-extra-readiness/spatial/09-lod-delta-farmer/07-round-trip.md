# 7. Round-trip — does a coarsened grid replay bit-identically from a delayed delta?

## What the design says

`lat.md/spatial-internals.md#Delta encoding`: `decodeDelta` requires and verifies `checksumV2`, rejects unsorted or out-of-range chunk ids and payload-length mismatches, then overlays values onto a copy of the base raster, leaving the base untouched. Phase snapshots restore through `decodeFieldDelta` with authoritative `chunkLens`. `lat.md/spatial-realism.md#Grid snapshots` says restore reuses LOD warning flags and last-night-closed state.

## Source check

- `snapshot-delta.ts#decodeDelta` validates kinds, chunk geometry, ascending uniqueness, payload length, `checksum` and `checksumV2`, copies the base (`new Float32Array(base)`), and overlays dirty chunks.
- `grid-tick.ts#decodeFieldDelta` validates `kind`, base length, `chunkLens` alignment, per-chunk geometry via `chunkCellRange`, then calls `decodeDelta` and overlays the grid-chunk slices.
- `persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay` restores the base record, applies every layer's `grid-chunk-delta-v1` via `decodeFieldDelta`, and re-verifies `assertRestoredGridChecksum`.
- `grid-tick.ts#restoreFieldGrid` restores rasters plus thermal arrays, dirty bits and the entry's `lodWarning`/`lodWarned` from the existing entry (so a resumed run does not re-warn).

## Probe evidence (seed 1)

**Coarsened delayed replay (probe 05):**

- Constructed field 1600 m × 1600 m → `ensureFieldGrid` allocated at `cellM=5` (102,400 cells, 25 chunks) with the non-null LOD warning.
- Snapshot at T0 (`moistureMm` base). Advance one tick slice (kernels run on dirty chunks). Snapshot at T1.
- `computeDirtyChunks(base, next, 4096)` → 25 chunks; `encodeDelta` → 409,600 payload bytes, `checksumV2=63564f30`.
- `decodeDelta(base, delta)` → `replayBitIdentical=true`, `firstMismatchIndex=-1`, `baseUnchanged=true`. Same `cellM` after the tick.

**Unit-scale round-trip (probe 04):**

- `decodeDelta(prev, encodeDelta(curr, dirty, 8))` is bit-identical to `curr` (Float32 `Object.is` over every cell); base `prev` untouched.
- Live 2-D layer: `decodeFieldDelta(baseEntry.layers.moistureMm, baseEntry.field.grid, encodeFieldDelta(...))` matches the live layer cell-for-cell, including all 52 dirty chunks.

**Persistence path (source-verified, cross-referenced from 08):** `restoreGridSnapshotsForReplay` uses the same `decodeFieldDelta`; this audit re-verified only the codec round-trip, not the cross-frame persisted replay divergence already reported by the grid-snapshot-replay audit.

## Works

- Coarsened (5 m) grids round-trip bit-identically from a delayed dirty-chunk delta.
- Base rasters are never mutated by decode.
- ChecksumV2/checksum enforcement is mandatory; geometry mismatch is rejected before overlay.
- Restore preserves the entry's LOD warning flags (so a resumed run does not double-warn).

## Defects

- **F-09 (low) replay state does not include a "replayable LOD" receipt.** There is no agent-visible record that a delta belongs to a coarsened grid (e.g. `cellM`/LOD warning inside the delta record); `GridDelta` carries `cells`, `chunkCells`, `dirtyChunks` and payload only. A replay consumer must carry `cellM` separately from the snapshot (`field.grid.cellM`), which works but is implicit.
- **F-08 (low)** no public replay/delta tool for the agent (see `06-delta-determinism.md`).
- **F-06 (low)** the `mustWarn` inconsistency does not affect restore (restore uses `existing?.lodWarning`), but does affect a caller that gates on `mustWarn`.

## Fix directions

1. Include `cellM` (and optionally the LOD warning hash) in `GridDelta`/`GridChunkDelta` metadata so a replayed delta is self-describing.
2. Add a regression test that decodes a delta into a base snapshot and asserts the `gridLiveChecksum` matches the post-delay world (currently the unit tests only compare arrays).

## Evidence

- `probes/probe-05-delayed-replay.seed1.ts` / `.out`
- `probes/probe-04-dirty-delta.seed1.ts` / `.out`
- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#decodeDelta`
- `src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta`, `#restoreFieldGrid`
- `src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay`
