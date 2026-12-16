# Stage 5 — Persistence

Question: taking a snapshot, are all layers and channels written and restored byte-for-byte?

## What works

- **source-verified** `io.ts#snapshotGrid` writes every `LAYER_NAMES` raster, both weight arrays, all six `runningDayQ` channels, `qDay`, dirty bits, soil capacity/wilting point, and both checksums (`io.ts:90-116`).
- **source-verified** `restoreGrid` allocates fresh rasters and copies each layer, throwing when a layer or accumulator is missing or mis-sized (`io.ts:119-180`), then restores dirty bits and verifies the checksum(s).
- **source-verified** `persistGridSnapshots` encodes every layer as a delta (`encodeAllLayerDeltas`, `grid-snapshots.ts:72-83`) and stores canonical JSON with a sha256 record hash; the replay path re-applies every layer delta.
- **source-verified** the live `snapshotFieldGrid` additionally persists the entry-local thermal sums/counts.

## Gaps

- The grid snapshot is version-1 only; a new layer requires a format bump and would make old records un-restorable (`restoreGrid` rejects non-version-1).
- The persisted record duplicates full rasters and deltas (snapshot-replay audit F3).

## Fix

- Add a forward-compatible layer list to the snapshot record (`layers: { name: ... }`) and read missing layers as neutral defaults on restore.
