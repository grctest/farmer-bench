# Stage 4 — Field delta decode

## Question

Does replay restore a byte-identical raster without mutating the base, rejecting geometry mismatches?

## Intended contract (docs)

`lat.md/spatial-internals.md#Delta encoding:35` says `decodeDelta` restores a delta deterministically. `grid-tick.ts#GridChunkDelta` doc (978-985) promises `decodeFieldDelta` restores with the base untouched, skipping clean chunks by reference. `lat.md/spatial-realism.md#Grid snapshots:25-29` promises replay restores rasters exactly.

## What works

- `decodeFieldDelta` (`src/farmbench/engine/spatial/grid-tick.ts:1038-1069`) copies the base (`const out = new Float32Array(base)` at 1051), so it never mutates the caller's raster. This is a code-level guarantee (the unit test at `grid-tick-wiring.test.ts:434-442` does not assert base immutability); the probes here verify the guards below, not that copy.
- Guard rails behave as documented. Probe `p15-codec2.ts` (`tamper`):
  - wrong `chunkLens` → `RangeError: delta cells mismatch` (via `decodeDelta`'s `delta.cells !== base.length` check at `snapshot-delta.ts:98`, because the recalculated `total` differs from declared cells);
  - corrupted checksum → `RangeError: delta checksum mismatch` (`snapshot-delta.ts:109-110`);
  - wrong base length → `RangeError: delta base length mismatch` (`grid-tick.ts:1043-1045`).
- The explicit 2D geometry guard at `grid-tick.ts:1060-1063` (`range.rows * range.cols !== expected`) rejects a chunk whose `chunkLens` disagrees with the grid.

## What is broken or missing for an AI agent

- **It cannot restore a byte-identical raster from a multi-chunk record**, because the encoder (stage 3) hands it a truncated/garbled payload. Probe `p15-codec2.ts`: `decodeFieldDelta(new Float32Array(6480), grid, record)` → `exact: 4768`, `wrong: 1712`, first wrong cell `4768` expected `139.45` got `0`. The geometry checks pass because `chunkLens` is internally consistent; the corruption is silent.
- **No production path reaches it.** Caller matrix: `decodeFieldDelta` appears only at `grid-tick.ts:1038`, the doc comment at 984, and `tests/unit/engine/grid-tick-wiring.test.ts:44,434,750`. `restoreFieldGrid` (`grid-tick.ts:937-976`) — the function actually called by the live session (`dispatcher.ts:384`) — uses `restoreGrid` (full raster) from `io.ts`, never `decodeFieldDelta`.
- Its encoder partner throws at `cellM 1/10`, so for those LODs no record reaches the decoder at all.

## Fix

1. Apply the stage-3 codec fix, then add a regression that `decodeFieldDelta` reproduces the live `moistureMm` raster bit-for-bit for **all** dirty chunks at `cellM 1/5/10`.
2. Route restore through the codec: in `createSession` (`dispatcher.ts:383-385`), when a persisted record has `kind === 'grid-chunk-delta-v1'`, call `decodeFieldDelta` instead of `restoreFieldGrid`; keep full-raster restore for legacy records.
3. Export the helper on a public barrel if an agent-facing replay tool is to call it (stage 7 fix).

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta:1038-1069`, `#restoreFieldGrid:937-976`; `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#decodeDelta:94-124`; `src/farmbench/runner/dispatcher.ts:382-385`; `tests/unit/engine/grid-tick-wiring.test.ts:416-446`; probe `p15-codec2.ts` (`roundTrip`, `tamper`); `lat.md/spatial-internals.md#Delta encoding:31-35`; `lat.md/spatial-realism.md#Grid snapshots:25-29`.
