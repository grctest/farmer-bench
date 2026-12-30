# 05 — Persistence call

**Stage question:** find the live caller that writes grid records; does it carry the field-level delta, not the bench delta?

**Outcome: pass.** The live caller chain writes `grid-chunk-delta-v1` field-level records through `encodeRecordFieldDelta`, keyed to the newest state snapshot id with a canonical SHA-256 `record_hash`. The `grid-delta-v1` bench record is used only *inside* that field delta as the packed payload codec, not as the persisted record.

## Live caller chain (`source-verified`, confirmed by probe 02)

```
invokeTool('end_phase')
  → runner/phase-advance.ts#commitSessionPhase
  → runner/session-commit.ts#commitSessionPhase → #snapshotSessionGrid
  → engine/spatial/grid-tick.ts#snapshotFieldGrid → io.ts#snapshotGrid
  → persistence/run-store.ts#commitPhase (and #writeSnapshot)
  → persistence/snapshot-storage.ts#writeSnapshotImpl
  → persistence/grid-snapshots.ts#persistGridSnapshots
  → #encodeAllLayerDeltas → grid-tick.ts#encodeRecordFieldDelta
  → #encodeChunkSlices → parallel/snapshot-delta.ts#encodeDelta
```

- `snapshot-storage.ts#writeSnapshotImpl` inserts the `state_snapshot` row and then calls `persistGridSnapshots(db, runId, snapshotId, gridSnapshots)` (line ~107) whenever grid records are supplied.
- `grid-snapshots.ts#persistGridSnapshots` writes `INSERT INTO grid_snapshot (snapshot_id, run_id, field_id, seed, record_json, record_hash)` for every field, with `record: { ...record, kind: 'grid-chunk-delta-v1', deltas }` and `record_hash = sha256HexUtf8(canonicalStringify(persisted))`.
- `session-commit.ts#snapshotSessionGrid` captures every entry in `session.gridWorld.store` through `snapshotFieldGrid(entry.seed, entry.field.grid.fieldId, session.gridWorld)` for each phase commit.
- `run-store.ts#commitPhase` → `writeSnapshotImpl(..., () => gridSnapshots?.())` is the live per-phase write; `attempt.ts` also writes a terminal snapshot with `snapshotSessionGrid(session)` before scoring.
- `readLatestGridSnapshots` selects the grid rows bound to the newest `state_snapshot` id (`ORDER BY field_id`), re-hashes each `record_json` and throws `PersistedDataError('INVALID_PERSISTED_DATA', ...)` on mismatch; `restoreGridSnapshotsForReplay` then decodes each delta.

## Probe 02 confirmation (`runtime-probed`)

```
RECORDS 1 [{
  fieldId: "F-001", kind: "grid-chunk-delta-v1", layerKeys: 18, deltas: 18,
  deltaKinds: ["grid-chunk-delta-v1"],
  deltaCellTotal: 2912400, baseCellsPerLayer: 2912400, totalGridCellsPerLayer: 161800
}]
```

The persisted kind is `grid-chunk-delta-v1` for all 18 layers (not `grid-delta-v1` at the top level), the base raster is present, and the inner `delta` records are `grid-delta-v1`.

## Works / broken / fix

- **Works:** the persistence layer uses the field-level delta record; record hash verification fails closed on read; snapshot-id binding means a restarted snapshot swaps the whole grid set.
- **Observation (F-02):** each record carries both full base and delta — see `03-field-delta-encode.md`.
- **Fix:** none required for the codec wiring itself; when addressing F-02 keep the `kind: 'grid-chunk-delta-v1'` outer record and `record_hash` binding unchanged.

