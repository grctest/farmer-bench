# Stage 5 — Build, repair and condition restoration

**Result: Partially functional.** Direct cash repair is complete and idempotent; construction restores at most 10 points and only through a second tool call after the order completes (M-03).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Repair tool | `repair_infrastructure_asset`, `operations`, `M/A/E` | `src/farmbench/tools/registry/infrastructure.ts:271-386` | source-verified |
| Direct repair guards | `NO_REPAIR_NEEDED` when healthy; `INSUFFICIENT_CASH` before posting | `src/farmbench/tools/registry/infrastructure.ts:350-366` | source-verified |
| Direct repair write | condition 100, `failed: false`, inspection stamps, clears notice stamps, one `repairs`/`cash` posting | `src/farmbench/engine/infrastructure-assets.ts:996-1052` | source-verified |
| Idempotency | early return when healthy; a second call is a strict no-op | `src/farmbench/engine/infrastructure-assets.ts:1007`; committed `tests/unit/asset-fixes-infrastructure.test.ts` (`F-07`) | source-verified / committed-artifact |
| Construct gain | `CONSTRUCT_CONDITION_GAIN_PCT = 10`, capped at 100 | `src/farmbench/engine/infrastructure-assets.ts:110`, `:1092-1095` | source-verified |
| Construct idempotency | refused when `lastConstructWorkOrderId` equals the order id | `src/farmbench/engine/infrastructure-assets.ts:1080-1090`; committed `F-01/SL-001` | source-verified / committed-artifact |
| Construct provenance | stamps work-order/machine ids; posts no cash | `src/farmbench/engine/infrastructure-assets.ts:1118-1148` | source-verified |
| Order creation | `start_work_order operation=construct assetId=<pump>` stamps `construct_infrastructure` with a 10-point gain | `src/farmbench/tools/registry-work-orders.ts:403-433`; `tools/registry/scheduler.ts:337-368` | source-verified |
| Construct application | only `repair_infrastructure_asset` with a completed bound order applies it | `src/farmbench/tools/registry/infrastructure.ts:289-349` | source-verified |
| Completion hook | `applyFieldOperationCompletion` is a no-op for `construct_infrastructure` | `src/farmbench/engine/crop-operations.ts:1592-1596` | source-verified |
| Failed job | non-complete/unbound order → `PRECONDITION_FAILED`; replay → `NO_CONSTRUCT_REMAINING`; nothing minted | `src/farmbench/tools/registry/infrastructure.ts:290-337` | source-verified |
| Linked storage clear | `clearLinkedStorageFailure` is reached from `repair_structure` for linked bins/silos/coolers, not for a pump | `src/farmbench/tools/registry/machinery-repair.ts:637`; `infrastructure-assets.ts:968-993` | source-verified |

## Finding M-03 (Medium)

The construct order completes and charges its resources without touching the pump's condition; the asset moves only on a second `repair_infrastructure_asset { assetId, work_order_id }` call, with no notice explaining the follow-up. Fix: apply the construction effect at completion, or emit a notice naming the order id and the repair tool. Positive regression: one completed order yields exactly +10 condition; negative: a failed/cancelled or replayed order yields nothing.

## Trace

`repair_infrastructure_asset` (direct) → cash guard → `repairInfrastructureAsset` → condition 100 / failed false / one posting. `start_work_order construct assetId` → scheduler dispatch → completion (no asset effect) → `repair_infrastructure_asset` with the order id → `applyInfrastructureConstruction` (+10, idempotent). A rejected call returns the original state, so neither condition nor cash is minted.
