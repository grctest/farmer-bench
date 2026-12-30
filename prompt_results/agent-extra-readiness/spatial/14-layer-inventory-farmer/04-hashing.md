# 04 — Hashing

## Question

Change one non-moisture layer; does the cell checksum change, proving the hash covers it?

## Answer

**Yes.** The checksum is a full-inventory hash, not a moisture hash.

## Source verification

- `src/farmbench/engine/spatial/grid.ts#hashCells` folds every supplied `Float32Array` per cell in row-major chunk order using FNV-1a over little-endian Float32 bits.
- `src/farmbench/engine/spatial/io.ts#snapshotGrid` calls `hashCells(field.grid, LAYER_NAMES.map(...))` for all 18 layers.
- `src/farmbench/engine/spatial/grid-tick.ts#gridLiveChecksum` hashes `LAYER_NAMES` (18) + `tickWeight` + `tickWeightThermal` + six `runningDayQ` accumulators + `qDay` per field, then folds the per-field digests into one world hash.
- `src/farmbench/engine/spatial/grid-tick.ts#refreshChecksum` (called at Night after a close) hashes all 18 layers via `hashCells`.
- `lat.md/spatial-internals.md#Cell addressing and hashing` documents the canonical address and FNV-1a digest.

## Runtime probe (`--seed 1`)

After a fallow day on the 64×64 m field, mutating `layers.nitrogenKgHa[0] += 10`:

| Digest | Before | After |
|---|---|---|
| `gridLiveChecksum()` | `e0921b97` | `2d51e8f7` |
| `hashCells(grid, [nitrogenKgHa])` | `5a33a4a9` | `756a9d7b` |
| `entry.checksum` (archive, Night-refreshed) | `5cdd27d8` | `5cdd27d8` (unchanged until next Night) |

The live checksum and the direct non-moisture layer hash both change, proving the non-moisture layer is covered. The Night-refreshed archive checksum is intentionally updated only when a Night close runs; that is a cadence choice, not missing coverage.

## What works

- Every one of the 18 named layers is covered by `hashCells`.
- Quality channel accumulators and closed `qDay` are covered by `gridLiveChecksum`.
- Snapshot integrity uses `checksumV2` over rasters, weights, accumulators, `qDay` and dirty bits (`src/farmbench/engine/spatial/io.ts#gridSnapshotChecksumV2`).

## What is broken or missing for an agent

1. **Checksums are visible, but layer attribution is not.** `get_grid_status` returns `checksum` and `liveChecksum`, so an agent can detect a change, but cannot tell which layer changed because no per-layer values are exposed.
2. **`liveChecksum` is whole-world.** `src/farmbench/tools/registry/grid.ts` computes `gridLiveChecksum(gridContext.gridWorld)` once and attaches the same value to every field row. An agent cannot attribute a checksum change to a field when multiple fields exist.
3. **The archive checksum lags behind live state.** `entry.checksum` is stale between Night closes by design; an agent that reads only `checksum` after a daytime mutation sees no change and may conclude the layer is unhashed.

## How to fix

- Add `fieldLiveChecksum` per field (hash only that field entry's arrays) to `liveGridSummary`.
- Document on the `checksum` field that it is the last Night-close archive checksum, while `liveChecksum` is live.
- Pair checksums with per-layer means/extents (same fix as [01-orientation.md](01-orientation.md)).
