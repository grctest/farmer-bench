# Stage 5 — Build, repair and condition restoration

**Result: Partially functional** (repair works; the `construct_infrastructure` work order has no completion effect, F-04).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Repair tool | `repair_infrastructure_asset` (`operations`, action `repair_infrastructure`, phase `M/A/E`) | `src/farmbench/tools/registry/infrastructure.ts:250` | source-verified |
| Repair guard | `NO_REPAIR_NEEDED` when not failed and condition >= 100; `INSUFFICIENT_CASH` when cash < repairCost | `src/farmbench/tools/registry/infrastructure.ts:326-339` | source-verified |
| Engine repair | Sets condition 100, `failed:false`, refreshes inspection date, posts one `repairs`/`cash` ledger entry | `src/farmbench/engine/infrastructure-assets.ts:964-1020` | source-verified |
| Repair idempotency | Second call returns state unchanged (guard at `:975`) | source-verified |
| Linked storage clear | `clearLinkedStorageFailure` sets `failed:false`, condition 100, no second cash charge | `src/farmbench/engine/infrastructure-assets.ts:936-961` | source-verified |
| Construct gain | `CONSTRUCT_CONDITION_GAIN_PCT = 10` | `src/farmbench/engine/infrastructure-assets.ts:110` | source-verified |
| Construct apply | `applyInfrastructureConstruction` idempotent on `lastConstructWorkOrderId`, bounded to 100 | `src/farmbench/engine/infrastructure-assets.ts:1031-1117` | source-verified |
| Construct work order | `createOperationWorkOrder` builds effect `construct_infrastructure` keyed by `assetId` | `src/farmbench/tools/registry-work-orders.ts:407-432` | source-verified |
| Auto-apply at completion | Only `construct_structure` is applied (`crop-operations.ts:1543-1546`); no `construct_infrastructure` completion handler | source-verified |
| Manual apply | Agent must call `repair_infrastructure_asset` with `work_order_id`/`order_id` bound to the asset | `src/farmbench/tools/registry/infrastructure.ts:265-325` | source-verified |

## Trace

Two restoration paths exist. Direct repair (`repair_infrastructure_asset` without a work-order id) sets condition 100 and charges `repairCostCents` once, guarded by cash and need. The construction path completes a `construct` work order with `assetId`, then the agent must call `repair_infrastructure_asset` with that order id; `applyInfrastructureConstruction` then adds only 10 points and posts no cash (the work order already settled its costs).

**Gap (F-04):** completing the `construct_infrastructure` work order by itself mutates nothing on the asset. There is no `construct_infrastructure` branch in `crop-operations.ts`/`crop-completion.ts` (only `construct_structure`). The gain is only realized through the separate repair call. A rejected/abandoned work order correctly grants no condition (`lastConstructWorkOrderId` is the only idempotency key), so no free-condition mint exists.

A second edge: `applyInfrastructureConstruction` clears `failed` only implicitly by dropping the fields when post-gain condition > 20 (`:1064-1085`); below/at 20 it re-stamps `failed` with a fresh date. This is consistent with the service threshold but opaque in the returned `conditionPct`.
