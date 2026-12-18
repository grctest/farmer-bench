# Stage 3 — Field delta encode

**Question (prompt §3.3):** does the live codec pack sorted dirty chunks with
per-chunk lengths and a deterministic payload?

## Docs consulted

- `lat.md/spatial-internals.md#Delta encoding` — `encodeDelta` is the shared
  deterministic codec; `grid-chunk-delta-v1` uses explicit `chunkLens`.
- `lat.md/spatial-realism.md#Grid snapshots` — "the tick produces
  `grid-chunk-delta-v1` via `encodeFieldDelta` or `encodeRecordFieldDelta`".

## What works

- `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:2112-2128` and
  `#encodeRecordFieldDelta:2135-2160` both funnel into `#encodeGridChunkDelta:2085-2108`
  → `#encodeChunkSlices:2059-2082`. Chunk ids come from a sorted `dirtyList()`
  (`:2123`, `:2145-2147`), `chunkLens` is computed per chunk from
  `chunkCellRange(...).rows * .cols` (:2067-2070) — authoritative for short 5/10 m
  edge chunks — and all dirty slices are packed into one Float32 vector in
  ascending chunk order (:2071-2078).
- The vector is fed to the shared `encodeDelta(packed, [0], total)` (:2080),
  producing `snapshot-delta.ts#GridDelta` (`grid-delta-v1`) with a base64
  little-endian Float32 payload, FNV-1a `checksum` and `checksumV2` over geometry
  + payload, no timestamps or wall clock (`snapshot-delta.ts:95-117`). Clean chunks
  emit no bytes (`total === 0 → encodeDelta(packed, [], 1)`).
- The wrapper record is `GridChunkDelta` (`grid-tick.ts:2039-2050`) with
  `kind: 'grid-chunk-delta-v1'`, `gridChunks`, `chunkLens`, `cells`, `cellsPerChunk`
  and the inner `delta`.

## What is broken or missing

- **`encodeFieldDelta` has no live caller (M1).** A source-wide search finds the
  definition at `grid-tick.ts:2112` and no call in `src/`. Its only callers are
  committed tests: `tests/unit/engine/grid-tick-wiring.test.ts:438`,
  `tests/unit/engine/p1-spatial-realism.test.ts:220`,
  `tests/unit/engine/grid-audit-fixes.test.ts:604`. The live writer is
  `persistence/grid-snapshots.ts#encodeAllLayerDeltas:71-83` →
  `grid-tick.ts#encodeRecordFieldDelta:2135` (chain:
  `snapshot-storage.ts#writeSnapshotImpl:104` → `grid-snapshots.ts#persistGridSnapshots:51`
  → `encodeAllLayerDeltas:78`). Yet `lat.md/spatial-realism.md:21,45` and
  `lat.md/spatial-internals.md:51` name `encodeFieldDelta` as the producer used for
  phase-snapshot replay. The documented live entry point is dead; a functionally
  equivalent one is live.
- The delta covers **whole dirty chunks** from the persisted record's dirty bits,
  not just changed cells (`encodeRecordFieldDelta:2145-2148`). Since the same
  record also stores full base rasters, this makes the delta redundant (M3, see
  stage 5/8).

## Fix

- Pick one: call `encodeFieldDelta(seed, fieldId, layer, world)` from the
  persistence writer (e.g., have `snapshotSessionGrid`/`persistGridSnapshots` use
  the live-world encoder), **or** rename `encodeRecordFieldDelta` to
  `encodeFieldDelta` / collapse the two into one public entry point and update
  `lat.md/spatial-realism.md:21,45` and `lat.md/spatial-internals.md:51` to name
  the actual live producer.

**Evidence label:** source-verified + committed-artifact (caller inventory).
