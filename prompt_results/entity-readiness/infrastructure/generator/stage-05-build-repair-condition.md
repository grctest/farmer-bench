# Stage 5 — Build, repair and condition restoration

**Result: Partially functional.** Direct cash repair is complete and idempotent; construction restores at most 10 points and only through a second tool call after the order completes (M-03).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Repair tool | `repair_infrastructure_asset`, `operations`, `M/A/E` | `src/farmbench/tools/registry/infrastructure.ts:271-386` | source-verified |
| Direct repair guards | `NO_REPAIR_NEEDED` when healthy; `INSUFFICIENT_CASH` before posting | `src/farmbench/tools/registry/infrastructure.ts:350-366` | source-verified |
| Direct repair write | condition 100, `failed: false`, inspection stamps, clears notice stamps, one `repairs`/`cash` posting | `src/farmbench/engine/infrastructure-assets.ts:996-1052` | source-verified |
| Power restored | `generatorInfrastructureFactor` returns 1 once failed is false and condition >20 | `src/farmbench/engine/power-system.ts:124-135` | source-verified |
| Idempotency | early return when healthy | `src/farmbench/engine/infrastructure-assets.ts:1007`; committed `tests/unit/asset-fixes-infrastructure.test.ts` (`F-07`) | source-verified / committed-artifact |
| Construct gain | `CONSTRUCT_CONDITION_GAIN_PCT = 10` | `src/farmbench/engine/infrastructure-assets.ts:110`, `:1092-1095` | source-verified |
| Construct idempotency | refused when `lastConstructWorkOrderId` equals the order id | `src/farmbench/engine/infrastructure-assets.ts:1080-1090` | source-verified |
| Order creation | `start_work_order operation=construct assetId=<generator>` stamps `construct_infrastructure` | `src/farmbench/tools/registry-work-orders.ts:403-433`; `tools/registry/scheduler.ts:337-368` | source-verified |
| Construct application | only `repair_infrastructure_asset` with a completed bound order applies it | `src/farmbench/tools/registry/infrastructure.ts:289-349` | source-verified |
| Completion hook | `applyFieldOperationCompletion` is a no-op for `construct_infrastructure` | `src/farmbench/engine/crop-operations.ts:1592-1596` | source-verified |
| Failed job | unbound/incomplete order → `PRECONDITION_FAILED`; replay → `NO_CONSTRUCT_REMAINING` | `src/farmbench/tools/registry/infrastructure.ts:290-337` | source-verified |
| Linked storage clear | `clearLinkedStorageFailure` serves linked bins/silos/coolers through `repair_structure`, not a generator | `src/farmbench/tools/registry/machinery-repair.ts:637`; `infrastructure-assets.ts:968-993` | source-verified |

## Finding M-03 (Medium)

The construct order completes and charges resources without touching the generator; the asset moves only on a second `repair_infrastructure_asset { assetId, work_order_id }` call, with no notice. During the gap, backup power stays disabled if the unit was failed. Fix: apply at completion or emit a notice naming the order id and repair tool. Positive regression: one completed order gives exactly +10; negative: failed/cancelled/replayed gives nothing.

## Trace

Direct repair → cash guard → `repairInfrastructureAsset` → 100 / failed false / one posting. Construct → order → completion (no effect) → repair tool with order id → `applyInfrastructureConstruction` (+10, idempotent). Rejected calls return the original state.
