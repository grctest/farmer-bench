# Stage 5 — Build, repair and condition restoration

**Result: Partially functional.** Direct cash repair is complete and idempotent; construction restores at most 10 points and only through a second tool call after the order completes (M-03).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Repair tool | `repair_infrastructure_asset`, `operations`, `M/A/E` | `src/farmbench/tools/registry/infrastructure.ts:271-386` | source-verified |
| Direct repair guard | `NO_REPAIR_NEEDED` when not failed and condition ≥100; `INSUFFICIENT_CASH` before posting | `src/farmbench/tools/registry/infrastructure.ts:350-366` | source-verified |
| Direct repair write | condition → 100, `failed: false`, inspection stamps, clears both notice stamps, one `repairs`/`cash` posting of `repairCostCents` | `src/farmbench/engine/infrastructure-assets.ts:996-1052` | source-verified |
| Repair idempotency | early return when healthy; a second call is a strict no-op | `src/farmbench/engine/infrastructure-assets.ts:1007`; committed test `tests/unit/asset-fixes-infrastructure.test.ts` (`F-07`) | source-verified / committed-artifact |
| Construct gain | `CONSTRUCT_CONDITION_GAIN_PCT = 10`, capped at 100 | `src/farmbench/engine/infrastructure-assets.ts:110`, `:1092-1095` | source-verified |
| Construct idempotency | refused when `lastConstructWorkOrderId` equals the order id | `src/farmbench/engine/infrastructure-assets.ts:1080-1090` | source-verified |
| Construct provenance | stamps `lastConstructWorkOrderId`/`lastConstructMachineId`; no cash posted | `src/farmbench/engine/infrastructure-assets.ts:1118-1121`, `:1123-1148` | source-verified |
| Construct order creation | `start_work_order operation=construct assetId=<gate>` stamps `construct_infrastructure` with the published 10-point gain | `src/farmbench/tools/registry-work-orders.ts:403-433`; `src/farmbench/tools/registry/scheduler.ts:337-368` | source-verified |
| Construct application | only the repair tool, given a **completed** bound order, calls `applyInfrastructureConstruction` | `src/farmbench/tools/registry/infrastructure.ts:289-349` | source-verified |
| Completion hook | `applyFieldOperationCompletion` returns the state unchanged for `construct_infrastructure` (only `construct_structure` is applied) | `src/farmbench/engine/crop-operations.ts:1592-1596` | source-verified |
| Free-condition guard | a non-complete or unbound order is refused `PRECONDITION_FAILED`; nothing is minted | `src/farmbench/tools/registry/infrastructure.ts:290-317` | source-verified |
| Linked storage clear | `clearLinkedStorageFailure` is reached from `repair_structure` for bins/silos/coolers only | `src/farmbench/tools/registry/machinery-repair.ts:637`; `src/farmbench/engine/infrastructure-assets.ts:968-993` | source-verified |

## Trace

Direct path: `repair_infrastructure_asset { assetId }` → cash guard → `repairInfrastructureAsset` → condition 100 / failed false / one repair posting → `applyInfrastructureServiceDerates` refreshes the field factors. Construct path: `start_work_order { operation: 'construct', assetId }` → scheduler dispatches the machine/operator → order completes → `repair_infrastructure_asset { assetId, work_order_id }` → `applyInfrastructureConstruction` gains 10 points, idempotent per order. A construct that lifts condition above `STRUCTURE_FAILED_CONDITION_PCT` (20) drops the `failed` stamp (`infrastructure-assets.ts:1096-1122`).

## Finding M-03 (Medium)

The construct order's completion is a silent no-op for infrastructure assets. The scheduler marks the order complete and charges its fuel/wear/labour, but the asset's condition does not move until the agent makes a second call. An agent that treats the completed order as the repair (the normal pattern for `construct_structure`, which is applied at completion) sees no change and no notice explaining why. Fix: apply `applyInfrastructureConstruction` from `applyFieldOperationCompletion` for `construct_infrastructure`, or emit a completion notice carrying the order id and `repair_infrastructure_asset` as the enabling tool. Positive regression: after a completed construct order the gate's condition is +10 without a second call. Negative: a failed/cancelled order grants nothing.
