# Stage 7 — Round-trip

**Question:** restore from the delta; does the coarsened grid replay bit-identically to the
pre-delay state?

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#decodeDelta` (`:121-182`) copies `base`,
  validates length/ids/payload/checksums, and overlays values into the copy without mutating
  `base`. `src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta` (`:2163-2212`) does the same
  at the 2-D chunk level, using `chunkLens` and `cellsOfChunk` so short 5/10 m edge chunks restore
  correctly.
- Live replay chain: `src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay`
  (`:228-267`) rebuilds a fresh world, calls `restoreFieldGrid` (`grid-tick.ts:1980-2033`), then for
  each persisted delta calls `decodeFieldDelta` and `.set(data)` onto the entry layer (`:243-252`),
  and verifies with `assertRestoredGridChecksum` (`:163-202`) against `record.checksumV2`.
- `src/farmbench/cli/commands/replay.ts:356-389` invokes it and prints
  `gridReplay.checksum`, `resumedChecksum` and `resumedMatches`. So a coarsened grid does replay
  bit-identically to the pre-delay state in the current checkout.

## What is broken or missing for the AI agent

- **The round-trip is masked by full base rasters (M2).** `persistGridSnapshots`
  (`grid-snapshots.ts:52-55`) writes `{ ...record, kind: 'grid-chunk-delta-v1', deltas }` — the
  record still contains every full raster layer. Replay restores those exact rasters first
  (`grid-snapshots.ts:243`) and only then overlays values that are already identical
  (`:244-252`). `assertRestoredGridChecksum` recomputes `checksumV2` from the already-exact base,
  so it cannot detect a broken or missing delta. The `encodeRecordFieldDelta` comment
  (`grid-tick.ts:2131-2133`, "base rasters retained only for clean chunks") contradicts what
  `persistGridSnapshots` actually stores. Consequently "deltas keep replay replayable" is not
  demonstrated: the delta is redundant decoration over a full snapshot.
- The replay CLI computes `deltaStats`/`verifiedChecksums` (`grid-snapshots.ts:257,265`) but does
  not emit them (`replay.ts:383-389`), so the agent/operator cannot see which chunks were
  re-applied or verify that the delta, not the base, carried the state.

## Fix

- Store a base raster once per field (or retain full rasters only for clean chunks, per the code
  comment) and bind later records to it; then `decodeFieldDelta` becomes the actual replay
  authority. Add a stale-base round-trip evidence field (`deltaStats`, `verifiedChecksums`) to
  the replay output and a test/gate that restores from an intentionally stale base.

*Evidence: source-verified; no dispatcher probe was run.*
