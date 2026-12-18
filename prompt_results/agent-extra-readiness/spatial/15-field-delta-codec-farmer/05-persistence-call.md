# Stage 5 — Persistence call

**Question (prompt §3.5):** find the live caller that writes grid records; does it
carry the field-level delta, not the bench delta?

## Docs consulted

- `lat.md/persistence-formats.md#Grid snapshots` — `persistGridSnapshots` writes
  records bound to a snapshot; `grid-chunk-delta-v1` on the wire; SHA-256
  `record_hash`; layer names sorted before encoding.
- `lat.md/persistence.md#Run store` — `commitPhase` binds state/transcript/grid rows
  in one transaction.

## What works — the live caller chain

1. `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:21-36` iterates the
   session's grid world and calls `snapshotFieldGrid` per entry.
2. `session-commit.ts#commitSessionPhase:77-96` passes that function as the
   `gridSnapshots` callback to `store.commitPhase`.
3. `src/farmbench/persistence/run-store.ts#commitPhase:513-534` →
   `commitPhaseImpl:1275-1298` → `writeSnapshotImpl(...)`.
4. `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:102-105` calls
   `persistGridSnapshots(db, runId, snapshotId, gridSnapshots)` when records exist.
5. `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots:40-69` calls
   `encodeAllLayerDeltas:71-83`, which sorts layer names and calls
   `grid-tick.ts#encodeRecordFieldDelta:2135` for each layer, then stores
   `{...record, kind: 'grid-chunk-delta-v1', deltas}` as canonical JSON with
   `record_hash = sha256HexUtf8(json)`.
6. The bench `grid-delta-v1` is only the inner `GridDelta` carried by the field
   wrapper; persistence never stores a bare `GridDelta` as the record kind.

So the answer is **yes**: the live persisted representation is the field-level
`grid-chunk-delta-v1` record, produced by `encodeRecordFieldDelta` (same codec core
as `encodeFieldDelta`), not the bench snapshot-delta wrapper.

## What is broken or missing

- **Doc-named producer mismatch (M1):** persistence does not call `encodeFieldDelta`
  even though `lat.md` names it as the producer (stage 3).
- **Deltas are redundant over the full base (M3):** `snapshotFieldGrid` →
  `io.ts#snapshotGrid:80-119` copies every layer into `record.layers` in full;
  `encodeRecordFieldDelta` then derives a chunk delta from those same full values.
  `readLatestGridSnapshots` returns the record with both the full base and the
  deltas. The delta carries the same bytes already present in the base.
- **Newest-snapshot selection (L3):** `grid-snapshots.ts#latestGridSnapshotId:117-130`
  queries `SELECT id FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1`.
  If a later state snapshot has no grid rows, `readLatestGridSnapshots:90-91`
  returns `[]` and replay restores no grid — earlier grid truth is hidden.
- **`writeSnapshotImpl:77-82` early return:** a re-commit with the same
  `(run_id, tick, state_hash)` reuses the row without rewriting grid records. Since
  `state_hash` covers `FarmState` but not the separate grid world, a grid divergence
  at identical state would not refresh the persisted grid (edge case, low).

## Fix

- Reconcile the producer name with the live one (M1) and make the delta load-bearing
  by blanking dirty cells in the stored base (M3).
- Change `latestGridSnapshotId` to select the newest snapshot id that actually has
  `grid_snapshot` rows (e.g. `SELECT snapshot_id FROM grid_snapshot WHERE run_id = ?
  ORDER BY snapshot_id DESC LIMIT 1`), keeping the empty-array case for a run with
  no grid rows (L3).
- Only early-return from `writeSnapshotImpl` when the grid bytes also match, or move
  grid persistence outside the dedup guard.

**Evidence label:** source-verified.
