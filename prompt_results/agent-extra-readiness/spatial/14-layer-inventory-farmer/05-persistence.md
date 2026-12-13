# Stage 5 — Persistence

Question: take a snapshot; are all layers and channels written and restored byte-for-byte?

## What the source shows

- `snapshotGrid` (`src/farmbench/engine/spatial/io.ts:83-122`) writes every `LAYER_NAMES` raster, every `QUALITY_CHANNELS` running array, `tickWeight`, `tickWeightThermal`, `qDay`, dirty bits, soil bounds, a v1 checksum over the 18 layers and a `checksumV2` over all persisted arrays (`io.ts:73-81`).
- `restoreGrid` (`io.ts:125-175`) rejects a non-v1 record, verifies `checksumV2` when present, allocates fresh rasters, validates each layer's length, restores every array and the dirty bits, and throws on checksum mismatch.
- The live tick snapshot extends the record with thermal fallback sums/counts and last-Night-closed state (`src/farmbench/engine/spatial/grid-tick.ts:1459-1487`), restored by `restoreFieldGrid` (`grid-tick.ts:1489-1530`).
- `persistGridSnapshots` stores the full record plus `grid-chunk-delta-v1` per layer (`src/farmbench/persistence/grid-snapshots.ts:53-84`); restore verifies the record hash (`grid-snapshots.ts:131-160`).

## Caveats

- The legacy v1 checksum covers only the 18 layers; weights, channels and `qDay` are protected only by `checksumV2`. Current records always carry v2, but `restoreGrid` accepts a v1-only record without validating the non-raster arrays.
- Deltas are redundant over the full base (see prompt 09 / `07-round-trip.md` there), but they do not weaken round-trip correctness.

## Verdict

**PASS** for the current wire format: all layers and channels are persisted and restored, with v2 checksum validation.
