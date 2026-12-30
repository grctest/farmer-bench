# SQLite commit

## Question

Find the live caller of `persistGridSnapshots`; does a real `endPhase` commit write grid rows, not just a unit test?

## Contracts (docs)

- [lat.md/persistence-formats.md#Snapshot storage module](../../../../lat.md/persistence-formats.md) — `writeSnapshotImpl` writes a snapshot with ledger/events and task/memory rows; retention deletes dependent grid rows.
- [lat.md/persistence-formats.md#Grid snapshots](../../../../lat.md/persistence-formats.md) — `persistGridSnapshots` writes records bound to a snapshot; rows are bound to the newest state snapshot id.
- [lat.md/persistence.md#Run store](../../../../lat.md/persistence.md) — every phase commit binds state, transcript and grid truth to one snapshot id.
- [lat.md/architecture.md#Run lifecycle](../../../../lat.md/architecture.md) — `endPhase` runs the tick; `openRunStore` commits phases.

## Live caller chain (verified)

1. `src/farmbench/runner/phase-advance.ts#commitSessionPhase` (L162, L204)
2. `src/farmbench/runner/session-commit.ts#commitSessionPhase` (L77) calls
   `session.persistence.store.commitPhase(..., () => snapshotSessionGrid(session))` at L95.
3. `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (~L1412) runs one `db.transaction`: day log → `writeSnapshotImpl` (with the grid thunk) → transcript → prune. `snapshotMode === 'phase'` (default) takes a snapshot per phase.
4. `src/farmbench/persistence/snapshot-storage.ts` L106-107 calls `persistGridSnapshots(db, runId, snapshotId, gridSnapshots)`.
5. `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` (L40) inserts one `grid_snapshot` row per field (`PRIMARY KEY (snapshot_id, field_id)`).

## Fixed-seed probe

`probes/probe-04-sqlite.seed1.ts` (output `probe-04-sqlite.seed1.out`) with a real `createManagedRun` store at `seed = "1"`:

| Moment | `grid_snapshot` rows |
|---|---|
| run open / opening snapshot (tick 0) | **0** |
| after 3 `end_phase` (tick 4) | **4** (snapshot ids 2..5, one row per snapshot for `F-001`) |
| after `advance_one_day` | 4 |

Each row's `record_json` decodes to `kind: 'grid-chunk-delta-v1'` with 18 `deltas` and the full base rasters; `persistGridSnapshots` is therefore reached from a real `end_phase`, not only unit tests.

## What works

- A real `end_phase` commit writes grid rows in the same SQLite transaction as state, day log and transcript.
- The row is content-hashed (`record_hash = sha256(canonicalStringify(persisted))`) and includes the base rasters plus per-layer deltas.

## What is broken or missing

- **Opening snapshot has no grid row.** `writeSnapshotImpl(db, meta.runId, state)` is called without `gridSnapshots` when the run is created (`src/farmbench/persistence/run-store.ts` L403 via `store.createRun`), so tick 0 has no persisted grid truth (probe 4: `rowsAtOpen = 0`). A replay from the opening frame therefore has to re-derive the grid; there is no persisted tick-0 raster to compare against.
- No grid-specific assertion at commit: the commit is correct but the day-1 rows only exist after the first tick has allocated the grid (expected).
