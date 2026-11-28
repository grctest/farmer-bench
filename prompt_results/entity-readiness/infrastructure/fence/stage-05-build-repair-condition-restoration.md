# Stage 05 — Build, repair and condition restoration (fence)

**Intent.** A direct repair restores condition to 100 and clears failure; a completed construct work order can also restore condition, idempotently, without minting free condition.

## End-to-end trace

| Gate | Current source (source-verified) | Result |
|---|---|---|
| Public tools | `repair_infrastructure_asset` (`tools/registry/infrastructure.ts`, order 59.93) accepts `assetId` plus aliases `work_order_id`/`order_id` | Pass |
| Guard paths | Unknown id -> `UNKNOWN_ID`; healthy asset -> `NO_REPAIR_NEEDED`; insufficient cash -> `INSUFFICIENT_CASH`; no completed construct order -> `PRECONDITION_FAILED`; all non-destructive | Pass |
| Direct repair | `engine/infrastructure-assets.ts#repairInfrastructureAsset` sets `conditionPct:100`, `failed:false`, inspection stamps; posts one `repairs`/`cash` pair at stored `repairCostCents` | Pass |
| Work-order branch | Lines 245-296 find a `complete` `construct` order and call `applyInfrastructureConstruction` (lines 565-651) with `CONSTRUCT_CONDITION_GAIN_PCT = 10`, stamped once on `lastConstructWorkOrderId` | Pass for helper |
| Work-order reachability | `createOperationWorkOrder` (`tools/registry-work-orders.ts` lines 335-341) requires a real `structureId` for `construct`; `applyFieldOperationCompletion` (`crop-operations.ts` lines 1216-1225) dispatches only `construct_structure`; the repair tool does not verify the order's bound asset matches the fence | F-01 |
| Linked storage | `clearLinkedStorageFailure` (lines 470-495) restores a linked `grain_bin`/`silo` asset; not applicable to a fence | Pass (N/A) |
| Idempotency | Replay -> `NO_CONSTRUCT_REMAINING`/`PRECONDITION_FAILED`; a failed job (built.applied false) grants no condition or cash | Pass |
| Observation / NAV | Condition 100 clears the NAV write-down and service derate via `applyInfrastructureServiceDerates` | Pass |

## Evidence matrix

| Claim | Symbol | Evidence | Status |
|---|---|---|---|
| Direct restore + cash | `repairInfrastructureAsset` lines 498-555 | source-verified | Pass |
| Construct gain = 10 | `CONSTRUCT_CONDITION_GAIN_PCT` line 89; `applyInfrastructureConstruction` lines 594-597 | source-verified | Pass |
| Work-order idempotency | `lastConstructWorkOrderId` check lines 582-586 | source-verified | Pass |
| Order creation needs structure | `registry-work-orders.ts` lines 335-341 | source-verified | F-01 |
| Completion dispatch | `crop-operations.ts` lines 1216-1225 | source-verified | F-01 |

**Findings:** F-01 (High). `applyStructureConstruction` (lines 940-1061) also clears a linked asset's failure only for structure-bound orders, not for this fence. **Regression:** positive — direct repair -> condition 100, `failed:false`, one ledger entry; work-order repair (after F-01 fix) -> +10 condition, no cash, one stamp. Negative — replayed order id and an order bound to another asset both fail with no mutation.
