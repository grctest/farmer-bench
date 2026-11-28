# Stage 05 — Cooler, grading, packaging and cull costs

Verify cooler nights, grading/packing batches, packaging consumables and cull share are posted from persisted state. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Cooling | storage.ts `hold_flowers` | source-verified | live |
| Quality/cull | flower-quality.ts `advanceFlowerQuality` | source-verified | live |
| Packing | value-added-processing.ts `processValueAddedBatch` | source-verified | live |
| Cooler asset | no flower cooler kind in `INFRASTRUCTURE_ASSET_KINDS` (infrastructure-assets.ts:134-145) | source-verified | absent |
| Cost line | no cut-keyed cooler/packaging/cull cost | source-verified | FBE-04/FBE-05 |

## End-to-end trace

- **Exposed**: holding/processing tools
- **Reachable**: graded lot can be held/processed
- **Executed**: quality decay and batch processing mutate state
- **Effective**: cull/downgrade reduces value in lot pricing, but not a cut budget
- **Observable**: lot grade/cooler days visible
- **Settled / durable**: generic ledger posts
- **Repeatable**: no caller waiver of cost

## Verdict

Partially functional. Finding: FBE-04 (Medium), FBE-05 (Medium).
