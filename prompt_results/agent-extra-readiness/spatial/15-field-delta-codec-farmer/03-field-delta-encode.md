# 03 — Field delta encode

**Stage question:** does the live codec pack sorted dirty chunks with per-chunk lengths and a deterministic payload?

**Outcome: pass on packing/determinism, with a storage defect.** `encodeRecordFieldDelta` → `encodeChunkSlices` → shared `encodeDelta` produces a sorted, length-prefixed, deterministic `grid-chunk-delta-v1` record. The persisted record, however, keeps the full base raster *and* the delta, so the delta duplicates data rather than replacing it.

## Evidence

### Probe 02/03 — persisted record shape and size (`runtime-probed`)

Command: `bun /tmp/probe-delta2.ts` (tick 1, seed 1; reads the newest `grid_snapshot` row).

```
GEOM  {"fieldId":"F-001","widthM":200,"heightM":809,"cellM":1,
       "rows":809,"cols":200,"cells":161800,"checksum":"697b51af","checksumV2":"b507ee37"}
SIZE  {"recordJsonBytes":36314470,"baseRasterRawBytes":11649600,"deltaCells":2912400}
REPLAY_TICK1 {"checksum":"b657016d","live":"b657016d","match":true,
              "deltaStats":{"F-001":{"layers":18,"chunks":936,"cells":2912400}}}
```

- `deltaCells` = 18 × 161,800 = every cell of every layer, because all 936 chunks were dirty.
- `recordJsonBytes` (36,314,470) is ~3.1× the raw Float32 base (11,649,600) and **contains both** the full base and the full delta. For a clean-chunk-only design the record should be near the raw base; here it is larger than a plain full snapshot would be.
- `checksumV2` is present and matches on restore (`REPLAY_TICK1`).

### Source trace (`source-verified`)

- `src/farmbench/engine/spatial/grid-tick.ts#encodeGridChunkDelta` (private) builds `{kind:'grid-chunk-delta-v1', fieldId, layer, cells, cellsPerChunk, gridChunks, chunkLens, delta}`.
- `src/farmbench/engine/spatial/grid-tick.ts#encodeChunkSlices` computes `chunkLens` from `chunkCellRange` (short edge chunks at 5/10 m), packs the dirty slices into a contiguous `Float32Array`, and calls `encodeDelta(packed, [0], total)` — one logical chunk over the packed vector.
- `src/farmbench/engine/spatial/grid-tick.ts#encodeRecordFieldDelta` is the encoder the persistence layer calls; it re-derives geometry via `createGridRef`, restores `record.dirtyBits`, and encodes `record.layers[layer]`.
- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta` is the shared deterministic codec: `sortedChunkIds`, little-endian Float32 bytes, base64 `payloadB64`, FNV-1a `checksum`, and `checksumV2` over cells/chunkCells/chunks/payload; no wall-clock input.
- `src/farmbench/persistence/grid-snapshots.ts#encodeAllLayerDeltas` sorts `Object.keys(record.layers)` before encoding, so the wire record is deterministic.
- `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` (the exported live-grid encoder documented in the `lat.md` docs) has **zero live callers** in `src/` — only `tests/unit/engine/{grid-tick-wiring,p1-spatial-realism,grid-audit-fixes}.test.ts` (F-04).

### Documentation mismatch (`source-verified`)

- `lat.md/spatial-realism.md#Grid snapshots` says the tick produces `grid-chunk-delta-v1` "via `encodeFieldDelta` or `encodeRecordFieldDelta`"; in fact only persistence (`grid-snapshots.ts`) calls `encodeRecordFieldDelta`, and the grid tick never calls either.
- `lat.md/spatial-internals.md#Delta encoding` says "For phase snapshots the grid tick uses a `grid-chunk-delta-v1` variant via `encodeFieldDelta`" — same inaccuracy.
- The inline comment on `encodeRecordFieldDelta` says "with the base rasters retained only for clean chunks", but `persistGridSnapshots` spreads `{ ...record, deltas }` and leaves `record.layers` fully populated.

## Works / broken / fix

- **Works:** sorted chunk ids, explicit per-chunk `chunkLens` (authoritative at 5/10 m), deterministic base64 payload and dual checksums; the shared bench codec is reused, not forked.
- **Broken (F-02):** full base + delta duplicates the dirty cells, inflating the stored JSON (~3× raw base) and making "delta" purely additive.
- **Broken (F-04):** `encodeFieldDelta` is a published helper with no live caller; docs cite it as the replay encoder.
- **Fix:** pick one representation — either zero dirty cells in the persisted base raster and keep the delta as authoritative, or drop the delta when the base is full. Correct the two `lat.md` references and the `encodeRecordFieldDelta` comment to match the live caller chain.

