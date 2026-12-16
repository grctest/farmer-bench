# Gate 5 - Persistent

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Persisted carriers survive rollover: `HealthEpisodeState` absolute ordinals; `InventoryLotState.wetHoldingHours`/`heatDamageApplied`; `FieldState` compaction/seedbank/carryover; `HerdMovementRecordState` and certificates; `programsState.applications` markers.
- Snapshots: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`.
- **Gap F-03-01 (Medium, repeat)**: the cause carrier persists but points at a retired herd, so the target cannot read it after replacement.
- Pending material-vector markers are capped (`MATERIAL_VECTOR_MARKER_CAP` = 8) and expire after 14 fresh days, so they are a bounded secondary carrier, not a durable cause record.

No silent field reset at day 365 was found in the sampled carriers.
