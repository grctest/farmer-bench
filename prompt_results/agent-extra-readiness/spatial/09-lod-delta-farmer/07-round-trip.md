# Stage 7 — Round-trip

Question: restore from the delta; does the coarsened grid replay bit-identically to the pre-delay state?

## What the source shows

- `decodeDelta` (`src/farmbench/engine/spatial/parallel/snapshot-delta.ts:94`) copies the base, decodes base64, **verifies the FNV checksum before overlaying** (`snapshot-delta.ts:109`), and writes chunk slices back. The base array is not mutated.
- The 2-D path adds explicit `chunkLens`: `decodeFieldDelta` (`src/farmbench/engine/spatial/grid-tick.ts:1664`) checks base length, chunk/lens length agreement, and per-chunk geometry (`rows × cols === chunkLens[i]`), then overlays. This fixes the short-edge-chunk problem at 5/10 m described in `lat.md/spatial-internals.md#Delta encoding`.
- The live replay path is `restoreGridSnapshotsForReplay` (`src/farmbench/persistence/grid-snapshots.ts:228`), called by `src/farmbench/cli/commands/replay.ts:344`. It calls `restoreFieldGrid` first (which validates the snapshot checksum/checksumV2, `grid-tick.ts:1489-1530`), then overlays each delta, then `assertRestoredGridChecksum` recomputes checksumV2 (`persistence/grid-snapshots.ts:163-200`).

## Why the round-trip is exact but weak evidence

`persistGridSnapshots` stores `{ ...record, kind: 'grid-chunk-delta-v1', deltas }` (`persistence/grid-snapshots.ts:57-70`) where `record.layers` is the **full** raster set. The deltas are encoded from that same record and dirty bits (`encodeRecordFieldDelta`), so on restore the base already equals the post-delta state; the overlay writes identical values. The round-trip is bit-identical, but it does not prove that a delta **against an earlier base** reconstructs the state: the test is self-referential.

## Robustness gaps

- `decodeDelta` never checks that the payload float count equals the sum of chunk spans; a short payload zero-fills, a long payload is ignored.
- The header (`dirtyChunks`, `chunkCells`) is not covered by the checksum.
- `decodeFieldDelta` ignores `record.delta.dirtyChunks` entirely (the codec is fed one logical chunk `[0]`), so the inner record's dirty list is not cross-checked against `gridChunks`.

## Verdict

**Bit-identical restore: PASS by construction.** **Meaningful delayed-replay proof: partial** — the persisted base makes the delta redundant, so the round-trip cannot fail even if the delta were wrong (only a checksum/geometry error would throw). No runtime probe was run.
