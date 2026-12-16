# Stage 5 — Persistence call

Question: does the live caller that writes grid records carry the field-level delta, not the bench delta?

## What works

- **source-verified** `runner/session-commit.ts#commitSessionPhase` → `RunStore.commitPhase(..., () => snapshotSessionGrid(session))` → `persistence/snapshot-storage.ts#writeSnapshot` → `persistGridSnapshots(db, runId, snapshotId, records)` (`run-store.ts:1286-1300`; `snapshot-storage.ts:103-105`).
- **source-verified** `persistGridSnapshots` (`grid-snapshots.ts:40-69`) rewrites each record as `{ seed, record: { ...record, kind: 'grid-chunk-delta-v1', deltas: encodeAllLayerDeltas(record) } }`, where each delta comes from `encodeRecordFieldDelta` - i.e. the field-level `GridChunkDelta`, not the bench `GridDelta`.
- **source-verified** the JSON is canonical and stored with a sha256 `record_hash`.

## Gaps

- The record still carries the full base rasters alongside the deltas, so the delta is not the sole source of truth on replay.

## Fix

- Persist an allocation descriptor plus deltas instead of full rasters (or document the base as authoritative).
