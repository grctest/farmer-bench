# Stage 6 — Delta determinism

**Question:** drive `encodeDelta`; are bytes sorted and checksummed so coarsened deltas cannot drift
between runs?

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta` (`:78-118`) sorts and
  validates chunk ids through `sortedChunkIds` (`:43-62`): ascending, unique, in range; it packs
  little-endian Float32 cell values (`:87-99`), base64-encodes with `Buffer` or `btoa` (`:101-108`),
  and emits `checksum` (FNV-1a over payload bytes, `hashBytes:185-192`) plus `checksumV2` over
  `cells|chunkCells|dirtyChunks|payload` (`hashDeltaV2:195-212`). No timestamp or wall-clock input,
  so bytes are deterministic.
- `decodeDelta` (`:121-182`) requires sorted ids, checks payload length against chunk spans, and
  verifies both checksums before overlaying onto a copy of the base (base untouched).
- **Live replay path, not just tests:** `src/farmbench/engine/spatial/grid-tick.ts#encodeChunkSlices`
  (`:2059-2082`) packs dirty 2-D chunks via `cellsOfChunk` in ascending `gridChunks` order, computes
  authoritative `chunkLens` from `chunkCellRange` (short edge chunks at 5/10 m), and calls the
  shared `encodeDelta(packed, [0], total)` (`:2080`). `encodeFieldDelta` (`:2112-2128`) and
  `encodeRecordFieldDelta` (`:2135-2160`) feed it; `src/farmbench/persistence/grid-snapshots.ts#encodeAllLayerDeltas`
  (`:72-83`) → `persistGridSnapshots` (`:40-69`) stores `grid-chunk-delta-v1` records.
- On restore, `decodeFieldDelta` (`grid-tick.ts:2163-2212`) validates sorted/in-range chunk ids,
  `chunkLens` geometry, and `cellsPerChunk` agreement before delegating to `decodeDelta`.

## What is broken or missing for the AI agent

- `computeDirtyChunks` remains a test/bench-only twin (Stage 5), so the *detection* half of the
  documented determinism story is not the one on the replay path; the encoding half is live.
- The inner `checksumV2` covers a single logical chunk (`dirtyChunks: [0]`) and does **not** include
  the outer `GridChunkDelta.gridChunks`/`chunkLens`; those are protected only by the geometry
  checks in `decodeFieldDelta` plus the raster-level `checksumV2` in
  `grid-snapshots.ts#assertRestoredGridChecksum:163-202`. This is adequate today but means the
  wire record is not self-verifying at the outer level.
- There is no validity gate proving delta determinism across runs: grep of `src/farmbench/validity/`
  finds no `GRID_LOD`, `gridReplay`, `deltaStats` or `maxGrid` reference. Determinism rests on
  unit tests (not run here) rather than a published evidence artifact.

## Fix

- Fold the outer `gridChunks`/`chunkLens` into a record-level checksum (or include them in
  `GridDelta.checksumV2`), and publish a stale-base delta round-trip/evidence field through
  `restoreGridSnapshotsForReplay` and a validity gate.

*Evidence: source-verified; no dispatcher probe was run.*
