# Stage 5 - Build, repair and condition restoration

Verdict: **partially functional**. Cash repair works; the construct-restore path
is reachable only with a workaround.

## Evidence matrix

| Element | Surface / symbol | Evidence | Result |
| --- | --- | --- | --- |
| Cash repair tool | `repair_infrastructure_asset` - infrastructure.ts:246-359 | source-verified | pass |
| Repair effect | `repairInfrastructureAsset` sets condition 100, `failed:false`, posts `repairCostCents` - infrastructure-assets.ts:964-1021 | source-verified | pass |
| No-op guard | returns unchanged if not failed and condition>=100 - infrastructure-assets.ts:975 | source-verified | pass |
| Cash guard | tool refuses if cash < repairCost - infrastructure.ts:333-339 | source-verified | pass |
| Linked storage clear | `clearLinkedStorageFailure` restores linked bin/silo, no second charge - infrastructure-assets.ts:936-961 | source-verified | pass |
| Construct gain | `CONSTRUCT_CONDITION_GAIN_PCT = 10` - infrastructure-assets.ts:110 | source-verified | pass |
| Construct work order | `createOperationWorkOrder` sets `construct_infrastructure` effect keyed by assetId - registry-work-orders.ts:407-433 | source-verified | pass |
| Construct restore handler | `applyInfrastructureConstruction`, idempotent on `lastConstructWorkOrderId` - infrastructure-assets.ts:1031-1117 | source-verified | pass |
| Applied on completion? | `applyFieldOperationCompletion` only applies `construct_structure`; `construct_infrastructure` returns state unchanged - crop-operations.ts:1542-1550 | source-verified | **gap** |
| Repair-with-order branch | requires completed construct order bound to asset - infrastructure.ts:265-325 | source-verified | pass |
| Rejected job mints nothing | `built.applied===false` -> `PRECONDITION_FAILED`, no condition/cash - infrastructure.ts:303-312 | source-verified | pass |

## Trace

Two restoration routes exist. (a) Direct cash repair restores the asset to 100
and clears failure for `repairCostCents` (=150c for a field entrance). (b) A `construct`
work order keyed by `assetId` grants +10 condition, but only when the agent then
calls `repair_infrastructure_asset` with the completed `work_order_id`; the work
order completion itself does nothing for infrastructure assets. Idempotency is
enforced by `lastConstructWorkOrderId`, and a rejected order is non-destructive.

## Notes

- The `construct` order inherits the asset's `fieldId`. Because the failed field entrance
  blocks that field, the scheduler pauses the very order meant to repair it.
  A workaround is to pass an unblocked `fieldId` when starting the order, but a
  correct agent following the asset's own field is deadlocked. See F-FIELD-ENTRANCE-2.
- The prompt attributes infrastructure restoration to `applyStructureConstruction`;
  that function is structure-only (infrastructure-assets.ts:1439-1558). The
  infrastructure path is `applyInfrastructureConstruction` (1031). See F-FIELD-ENTRANCE-8.
