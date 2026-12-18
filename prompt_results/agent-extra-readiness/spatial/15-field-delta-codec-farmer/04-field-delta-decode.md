# Stage 4 — Field delta decode

**Question (prompt §3.4):** does replay restore a byte-identical raster without
mutating the base, rejecting geometry mismatches?

## Docs consulted

- `lat.md/spatial-internals.md#Delta encoding` — `decodeDelta` verifies `checksumV2`,
  rejects unsorted/out-of-range ids and payload-length mismatches, overlays onto a
  copy; `decodeFieldDelta` treats `chunkLens` as authoritative for edge chunks.
- `lat.md/spatial-internals.md#Grid IO` / `spatial-realism.md#Grid snapshots` —
  restore requires `checksumV2`; a missing/mismatched one throws.

## What works

- `src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta:2163-2212`:
  - requires `kind === 'grid-chunk-delta-v1'` (:2168-2170);
  - requires `base.length === record.cells === grid.cells` (:2171-2173);
  - requires `gridChunks.length === chunkLens.length` (:2174-2176) and
    `cellsPerChunk === delta.chunkCells` (:2177-2179);
  - walks chunk ids and rejects non-integer, non-ascending, out-of-range ids and
    any `chunkLens` entry that disagrees with `chunkCellRange` geometry
    (:2180-2201) — hardened since the prior audit;
  - decodes into a fresh `Float32Array(total)` via `decodeDelta` (:2202-2203),
    copies `base` into `out` and overlays packed cells, returning `out`
    (:2204-2211). The supplied base is never mutated.
- `snapshot-delta.ts#decodeDelta:121-182` re-sorts/validates ids, checks payload
  byte length against the chunk spans, verifies FNV `checksum` and `checksumV2`,
  and overlays exact little-endian Float32 values onto a copy (:137-181).
- Committed evidence: `tests/unit/engine/grid-audit-fixes.test.ts#GRID-07:558-618`
  checks `decodeDelta` rejects unsorted ids / bad `checksumV2` / bad payload and
  that `decodeFieldDelta` rejects reversed chunk ids;
  `tests/unit/engine/p1-spatial-realism.test.ts:203-243` decodes a non-contiguous
  dirty-chunk set byte-for-byte at 1/5/10 m.

## What is broken or missing

- **`decodeFieldDelta` is reached from a real session only via the plain CLI
  replay, not via session resume** (M2, stage 7). Its live caller is
  `persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay:246`, whose live
  caller is `cli/commands/replay.ts#runReplay:356`. `createSession` /
  `runReplayResume` bypass it.
- **The delta is not load-bearing (M3).** In the replay path the overlay is applied
  to a base that already holds the complete final raster (stage 5), so
  byte-identity of the decoded raster is guaranteed by the base, not by the delta.
  A no-op delta would still restore identically; a wrong delta would be caught only
  because `assertRestoredGridChecksum` (`grid-snapshots.ts:163-202`) compares the
  overlaid raster's `checksumV2` with the record's full-base `checksumV2`.
- The outer `GridChunkDelta` header (`gridChunks`, `chunkLens`) is validated
  geometrically inside `decodeFieldDelta` but has no checksum of its own there; it
  is authenticated only by the SQLite `record_hash` on the persisted record
  (`grid-snapshots.ts:56-64,101-113`). This is acceptable for the persistence path
  and is substantially resolved versus the prior audit (which called the header
  unauthenticated).

## Fix

- Route session resume through `restoreGridSnapshotsForReplay` (M2).
- Store the base raster with dirty-chunk cells blanked so `decodeFieldDelta` is the
  sole source of those values, and assert in `restoreGridSnapshotsForReplay` that
  the delta actually changed the base before trusting `checksumV2` (M3).

**Evidence label:** source-verified + committed-artifact (test inventory).
