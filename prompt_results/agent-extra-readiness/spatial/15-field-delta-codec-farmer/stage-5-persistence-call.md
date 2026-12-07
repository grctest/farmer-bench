# Stage 5 - Persistence call

Find the live caller that writes grid records; does it carry the field-level delta, not the bench delta?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `grid_snapshot` SQLite table |
| Registration/availability | phase commit |
| Handler | `persistGridSnapshots` |
| Engine mutation | DB insert |
| Scheduler/Night caller | `snapshot-storage.ts:104` <- `commitSessionPhase` |
| Persisted state/invariants | canonical JSON + SHA-256 record hash |
| Observation/alert | `readLatestGridSnapshots` re-verifies hash |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` (line 40), `#encodeAllLayerDeltas` (line 72); `src/farmbench/persistence/snapshot-storage.ts:104` |
| Evidence class | source-verified |

## Trace

The live caller is `persistGridSnapshots(db, runId, snapshotId, records)` from `snapshot-storage.ts:104`, fed by `snapshotSessionGrid` (`session-commit.ts:28-43`). For each record it builds `deltas = encodeAllLayerDeltas(record)` (one `GridChunkDelta` per layer via `encodeRecordFieldDelta`) and stores `{ ...record, kind: 'grid-chunk-delta-v1', deltas }` (`grid-snapshots.ts:51-55`). So the persisted representation is the field-level `GridChunkDelta`, not the bench `grid-delta-v1`. However the full base `record.layers` is retained alongside it (FD-1).

Result: **functional** (with FD-1 redundancy).
