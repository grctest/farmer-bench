# Stage 5 — Build, repair and condition restoration (`culvert`)

Verdict **Partially functional**. Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**

| Gate | Source | Result |
|---|---|---|
| Direct repair | `repairInfrastructureAsset` (`infrastructure-assets.ts:745-803`) | Pass |
| Construction helper | `applyInfrastructureConstruction` (813-899), `CONSTRUCT_CONDITION_GAIN_PCT=10` (92) | Partial (CUL-02) |
| Work-order creation | `createOperationWorkOrder` (`registry-work-orders.ts:300-341`) requires structureId | Fail |
| Completion dispatch | `applyFieldOperationCompletion` (`crop-operations.ts:1216-1225`) only `construct_structure` | Fail |
| Idempotency | `lastConstructWorkOrderId` stamp; `NO_REPAIR_NEEDED` guard | Pass |

**Complete trace**: `repair_infrastructure_asset` (`infrastructure.ts:227-331`, `assetId` + optional `work_order_id`) → with an order, requires `status:'complete'`/`operation:'construct'` then calls `applyInfrastructureConstruction` (+10, no second cash charge); otherwise checks health/cash then posts `repairs`/`cash` for 15,000c → state sets condition 100, `failed:false`, inspection stamps → Night/scheduler have no effect arm for non-structure assets (CUL-02) → invariants bound condition and failure dates → status tool offers repair → NAV restored to full basis. The repair tool never checks that a work order is bound to the repaired asset, so an unrelated completed structure order grants free condition.

**Finding**: CUL-02 (High).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureDueDay`, `advanceInfrastructureNight`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
