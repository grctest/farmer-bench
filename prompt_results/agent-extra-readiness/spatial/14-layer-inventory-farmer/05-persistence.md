# 05 — Persistence

## Question

Take a snapshot; are all layers and channels written and restored byte-for-byte?

## Answer

**Yes.** Snapshot and restore cover all 18 layers, all 6 accumulators, both weights, `qDay`, dirty bits and the two thermal fallback arrays, and verify them with `checksumV2`.

## Source verification

- `src/farmbench/engine/spatial/io.ts#snapshotGrid` iterates `LAYER_NAMES` and `QUALITY_CHANNELS`, copies the typed arrays into plain arrays, and adds `tickWeight`, `tickWeightThermal`, `qDay`, `dirtyBits`.
- `src/farmbench/engine/spatial/io.ts#restoreGrid` validates geometry and every array length, restores all layers and accumulators, then requires `checksumV2` and verifies both `checksumV2` and the legacy layer checksum.
- `src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid` extends the record with `thermalUnweighted` / `thermalCount`; `restoreFieldGrid` restores them.
- `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` encodes every key of `record.layers` (sorted) as a `grid-chunk-delta-v1` delta and writes the base record plus deltas; `readLatestGridSnapshots` and `restoreGridSnapshotsForReplay` read and restore them.
- Live caller chain: `runner/session-commit.ts` → `snapshotFieldGrid`; `persistence/snapshot-storage.ts:107` → `persistGridSnapshots`.

## Runtime probe (`--seed 1`)

Direct snapshot round-trip on the 64×64 m field:

- `snapshotFieldGrid` → `restoreFieldGrid` mismatch list: `[]` across 18 layers + 6 accumulators + `tickWeight` + `tickWeightThermal` + `qDay` + `thermalUnweighted` + `thermalCount`.
- `checksum` and `checksumV2` round-trip identically.
- In-memory `openRunStore(':memory:')` with a persisted session:
  - `get_grid_status` reports `snapshotId: 5` and 18 `snapshotLayers`.
  - `readLatestGridSnapshots` returns 1 record with all 18 layer keys and all 6 accumulator keys.
  - `restoreGridSnapshotsForReplay` returns `restoredChecksum: c0730ab2`, equal to live `gridLiveChecksum: c0730ab2`.

## What works

- Every layer and channel is written and restored byte-for-byte.
- `checksumV2` makes tampering of non-raster arrays (weights, accumulators, `qDay`, dirty bits) detectable.
- Snapshot layer metadata (layer name, dirty chunk ids, delta checksum) is visible through `get_grid_status` when a run store is attached.

## What is broken or missing for an agent

- The persisted snapshot is observable only as **metadata** through `get_grid_status`; an agent cannot read back per-layer values from the snapshot, so a restored layer at a surprising value cannot be diagnosed via tools.
- `snapshotLayers` is present only when the session has a run store; a raw dispatcher session without persistence returns `[]`.

## How to fix

- On `get_grid_status`, when `snapshotLayers` is present, include a bounded per-layer checksum or mean for the restored snapshot so an agent can compare live vs persisted layer state.
- Ensure the benchmark harness always attaches the run store to sessions so snapshot metadata is available to the agent.
