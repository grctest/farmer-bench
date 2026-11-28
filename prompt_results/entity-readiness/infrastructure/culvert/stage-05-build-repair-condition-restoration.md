# Stage 05 — Build, repair and condition restoration

Verify cash repair, construct work-order repair and no free condition. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed** (no dispatcher probe authorized).

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Cash repair | infrastructure-assets.ts:498-519 `repairInfrastructureAsset` -> condition 100, `failed:false` | source-verified | exact |
| Linked storage | `clearLinkedStorageFailure:470` mirrors the repair for linked bin/silo | source-verified | live |
| Construct gain | `CONSTRUCT_CONDITION_GAIN_PCT = 10` at :89; `applyStructureConstruction:940` | source-verified | published constant |
| Idempotency | `lastConstructWorkOrderId` stamp at :596 | source-verified | no double grant |
| Failed job | no condition posted for an unbound/failed work order | source-verified | fail-safe |

## End-to-end trace

- **Exposed**: `repair_infrastructure_asset` and `construct` work orders
- **Reachable**: cash or bound work order required
- **Executed**: handler calls engine repair; ledger posts once for cash path
- **Effective**: condition restored and gate cleared
- **Observable**: status shows restored condition
- **Settled / durable**: NAV bucket restored once
- **Repeatable**: idempotency stamp prevents repeat grants

## Verdict

Fully functional. Finding: none.
