# Gate 5 - Persistent

**Verdict: PASS**

- Evidence class: source-verified.
- Soil water, compaction, runoff stamps, pest pressure, rotation history, perennial yield history and herd condition are canonical state fields that survive snapshots/replay (`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`).
- Tile/pipe repair records are persisted with once-markers (`src/farmbench/engine/water-rights.ts#clearBurstFromField` removes stamp and cost marker only on repair; `src/farmbench/engine/tile-drainage.ts#repairTileBlowout`).
- Field history is bounded to four seasons (`src/farmbench/engine/field-history.ts`, committed-artifact).
- Deep compaction persists; its documented annual decay is not settled (see audits 01/06 F-01-01/F-06-01).
- No weather legacy was found to reset at day 365.
