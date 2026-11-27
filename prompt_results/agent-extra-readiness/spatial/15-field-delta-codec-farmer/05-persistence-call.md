# Stage 5 — Persistence call

## Question

Find the live caller that writes grid records; does it carry the field-level delta, not the bench delta?

## Intended contract (docs)

`lat.md/persistence-formats.md#Grid snapshots:31-35` says `persistGridSnapshots` writes records bound to a snapshot and `readLatestGridSnapshots` restores the newest. `lat.md/persistence.md#Run store:7-11` says every phase commit binds state, transcript, and grid truth together. `lat.md/runner-internals.md#Concurrency and commit helpers:49-53` names `snapshotSessionGrid` as the phase-commit grid capture. The lens hypothesis is that persistence writes the `grid-chunk-delta-v1` record.

## What works

- Live writer chain is real and hash-bound:
  `commitSessionPhase` (`src/farmbench/runner/session-commit.ts:61`, line 79 passes `() => snapshotSessionGrid(session)`) → `snapshotSessionGrid` (session-commit.ts:21-36) → `snapshotFieldGrid` (`grid-tick.ts:914-927`) → `GridTickSnapshot` record → `writeSnapshotImpl` (`snapshot-storage.ts:68-96`, line 96 `persistGridSnapshots(db, runId, snapshotId, gridSnapshots)`) → `INSERT INTO grid_snapshot` with `canonicalStringify(record)` and `sha256HexUtf8` hash (`grid-snapshots.ts:9-33`).
- Probe `p15-persist.ts`: `store.writeSnapshot` produced 2 `grid_snapshot` rows (tick-0 and phase commit); the stored row's `record_hash` matches a fresh `sha256HexUtf8(canonicalStringify(parsed))` (`recordHashMatches: true`); `readLatestGridSnapshots` returned 1 record whose checksum matched, and a manual `createSession(..., {gridSnapshots: loaded})` restored a world of size 1 with equal checksums.

## What is broken or missing for an AI agent

- **The stored record is a full raster, not the field-level delta.** Probe `p15-persist.ts`: stored `record_json` top-level keys are `[cellM, checksum, cols, dirtyBits, fieldCapacityMm, fieldId, heightM, layers, qDay, rows, runningDayQ, thermalCount, thermalUnweighted, tickWeight, tickWeightThermal, version, widthM, wiltingPointMm]`; `hasKindGridChunkDeltaV1: false`, `hasFullLayers: true`, `layerCount: 18`, `checksum: "8daecb75"`. There is no `kind`, no `gridChunks`, no `chunkLens`, no nested `delta`.
- `snapshotFieldGrid` (`grid-tick.ts:921`) calls `snapshotGrid` (`io.ts:41-76`), which serializes **every** layer via `Array.from(field.layers[name])` and all accumulators. So persistence stores whole rasters; `encodeFieldDelta` is not in this chain.
- Conversely, `readLatestGridSnapshots` (`grid-snapshots.ts:36-73`) is exposed on the `RunStore` interface (`run-store.ts:172`, facade 569-571) but has **no production caller**: grep over `src`/`scripts` finds only its definition and facade; the sole real invocation is `tests/unit/persistence/run-store.test.ts:440`. Persisted grid records are written but never read back by a shipped session.
- The `grid_snapshot` write is unconditional for any phase commit that supplies records; there is no size cap and no codec marker, so an agent cannot tell which encoding a row uses or budget its storage.

## Fix

1. Extend the `grid_snapshot` row (or add a companion table) with `codec_kind`, `snapshot_id`, `layer`, `grid_chunks` and a delta hash; have `snapshotSessionGrid` emit `encodeFieldDelta` records (after stage-3 fix) alongside or instead of full rasters, and `createSession` consume them (stage 4/7).
2. Add a production caller for `readLatestGridSnapshots`: the replay/season resume path should load the newest grid records and pass them as `gridSnapshots` to `createSession`.
3. Add a regression asserting a committed phase's stored row has `codec_kind === 'grid-chunk-delta-v1'` and that a fresh session restores its rasters bit-identically.

## Evidence citations

`src/farmbench/runner/session-commit.ts#snapshotSessionGrid:21-36`, `#commitSessionPhase:61,79`; `src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid:914-927`; `src/farmbench/engine/spatial/io.ts#snapshotGrid:41-76`; `src/farmbench/persistence/snapshot-storage.ts:68-96`; `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots:9-33`, `#readLatestGridSnapshots:36-73`; probe `p15-persist.ts` (`persistedRecord`, `persistedReadRestore`); `lat.md/persistence-formats.md#Grid snapshots:31-35`; `lat.md/runner-internals.md#Concurrency and commit helpers:53`.
