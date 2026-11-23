# Stage 2 — Snapshot

## Question

Driving `snapshotFieldGrid`, does it produce a checksummed record for the field's live grid world?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (lines 13–17) says rasters hold per-cell layers advanced on a fixed cadence in dirty chunks, and `lat.md/spatial-realism.md#Grid snapshots` (lines 25–29) says `snapshotFieldGrid` round-trips a field with a checksum. `src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid` (line 914) extends `snapshotGrid` (`spatial/io.ts`) with the entry-local unweighted thermal arrays that preserve Night-close fallback behavior. The header comment at grid-tick.ts lines 31–36 states the record is JSON-safe so the persistence layer can store it alongside a phase snapshot.

## What works

- With a realism world, `ensureFieldGrid` allocates `F-001` and `snapshotFieldGrid('1','F-001',world)` returns a `GridTickSnapshot` with 18 raster layers, 1620 cells (`cellM: 10`), `dirtyBits`, running-day accumulators, thermal arrays, and a `checksum` (`.probe-s08-core.ts`: `checksum: 319872dc…`, `layers: 18`, `cells: 1620`).
- The checksum is an FNV-style raster digest over all layers (`src/farmbench/engine/spatial/grid-tick.ts#refreshChecksum:361` → `src/farmbench/engine/spatial/grid.ts#hashCells`), refreshed at Night close and at explicit snapshot calls, not on every M/A/E tick (grid-tick.ts lines 805–808). This keeps the hot path cheap.
- `GRID_TICKS_PER_YEAR = 1460` (grid-tick.ts:110) fixes the cadence documented in `lat.md/spatial-realism.md#Grid snapshots`; `standard` runs return state by reference (`gridTickEnabled`, line 217), preserving legacy hashes.
- The record survives canonical JSON serialization: `persistGridSnapshots` writes `canonicalStringify(record)` and its SHA-256 digest (`src/farmbench/persistence/grid-snapshots.ts:20-27`); observed row size was ~181–182 KB per field (`.probe-s08-commit.ts`).

## What is broken or missing for an AI agent

- No tool invokes `snapshotFieldGrid`. The probe's six plausible tool names were rejected (Stage 1), so the agent can only observe the *live* checksum via `get_grid_status`; it cannot request or name a snapshot id, and cannot trigger one on demand.
- Snapshot capture is implicit and cadence-bound: `snapshotSessionGrid` (`src/farmbench/runner/session-commit.ts:21`) walks `session.gridWorld.store` at commit time, so the agent has no action that says "snapshot now" and no confirmation that a snapshot was taken.
- `GridTickSnapshot` is not exported on any public barrel (Stage 1), so the record shape is only discoverable by reading internal source.

## Fix

1. Add a `snapshot_field_grid` tool that calls `snapshotFieldGrid(seed, fieldId, session.gridWorld)`, stores the returned record on a bounded session-held list, and returns `{fieldId, checksum, cells, layers}` plus the enabling replay tool name.
2. Surface the capture in `buildObservation` so the agent sees the newest checksum and an id it can pass to the replay tool.
3. Export `GridTickSnapshot`/`GridSnapshotRecord` through `src/farmbench/public/persistence.ts` and regenerate the API manifest.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid:914`, `#refreshChecksum:361`, `#GRID_TICKS_PER_YEAR:110`, `#gridTickEnabled:217`; `src/farmbench/engine/spatial/io.ts#snapshotGrid`; `src/farmbench/persistence/grid-snapshots.ts:20-27`; `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:21`; `--seed 1` probe `.probe-s08-core.ts` fields `roundTrip.checksum`, `roundTrip.layers`, `roundTrip.cells`, `roundTrip.bytesApprox`.
