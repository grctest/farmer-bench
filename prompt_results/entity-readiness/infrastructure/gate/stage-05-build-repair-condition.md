# Stage 5 — Build, repair and condition restoration

**Result: Partially functional** (repair works; `construct_infrastructure` completion is inert, F-04).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Repair tool | `repair_infrastructure_asset` (`operations`, action `repair_infrastructure`, phase `M/A/E`) | `src/farmbench/tools/registry/infrastructure.ts:250` | source-verified |
| Repair guards | `NO_REPAIR_NEEDED`; `INSUFFICIENT_CASH` | `src/farmbench/tools/registry/infrastructure.ts:326-339` | source-verified |
| Engine repair | condition 100, `failed:false`, one `repairs`/`cash` entry | `src/farmbench/engine/infrastructure-assets.ts:964-1020` | source-verified |
| Repair idempotency | Second call returns unchanged | `src/farmbench/engine/infrastructure-assets.ts:975` | source-verified |
| Linked clear | `clearLinkedStorageFailure` restores linked asset, no second charge | `src/farmbench/engine/infrastructure-assets.ts:936-961` | source-verified |
| Construct gain | `CONSTRUCT_CONDITION_GAIN_PCT = 10` | `src/farmbench/engine/infrastructure-assets.ts:110` | source-verified |
| Construct apply | `applyInfrastructureConstruction`, idempotent on `lastConstructWorkOrderId`, max 100 | `src/farmbench/engine/infrastructure-assets.ts:1031-1117` | source-verified |
| Construct order | `construct_infrastructure` keyed by `assetId` | `src/farmbench/tools/registry-work-orders.ts:407-432` | source-verified |
| Auto-apply | Only `construct_structure` handled at completion | `src/farmbench/engine/crop-operations.ts:1543-1546`; `crop-completion.ts:1679` | source-verified |
| Manual apply | Repair tool with bound `work_order_id`/`order_id` | `src/farmbench/tools/registry/infrastructure.ts:265-325` | source-verified |

## Trace

Direct repair sets condition 100 for `repairCostCents` once (cash- and need-guarded). The construction path completes a `construct` order then requires a second `repair_infrastructure_asset` call with the order id; `applyInfrastructureConstruction` adds 10 points and posts no cash.

**Gap (F-04):** completing the `construct_infrastructure` order alone changes nothing on the gate; only `construct_structure` has a completion branch. No free-condition mint: the work-order id is the sole idempotency key and an unbound order is rejected.
