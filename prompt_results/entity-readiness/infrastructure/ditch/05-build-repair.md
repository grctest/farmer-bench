# 5. Build, repair and condition restoration

## Scope

`repairInfrastructureAsset` must restore condition to 100 and `failed:false`;
`clearLinkedStorageFailure` must do the same for a linked asset;
`CONSTRUCT_CONDITION_GAIN_PCT = 10` and the construct path must restore
condition from a real `construct` work order, idempotently; a failed job must not
grant condition or cash for free.

## Verdict

**Partially functional.** The direct repair and the construct claim are present
and idempotent, but the construct path is blocked by the field gate
([DITCH-01](findings-and-fixes.md)), its completion is inert and
unannounced ([DITCH-02](findings-and-fixes.md)), and the construct
restore keeps notice-suppression stamps
([DITCH-11](findings-and-fixes.md)).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed `repair_infrastructure_asset` | pass | source-verified | `tools/registry/infrastructure.ts` 319–443; phase M/A/E; order 59.93; one registry entry |
| Schema | pass (with alias gap) | source-verified | declared: `assetId` (required), `work_order_id`, `order_id`; required group adds `asset_id`; validation admits camel `workOrderId` while handler reads snake only (DITCH-08) |
| Reachable | pass | source-verified | no state prerequisite; cash checked only on the direct branch |
| Direct repair branch | pass | source-verified | rejects if `!failed && condition>=100` (`PRECONDITION_FAILED`, `NO_REPAIR_NEEDED`); checks cash (`INSUFFICIENT_CASH` + `borrow_operating_line`); calls `repairInfrastructureAsset` |
| `repairInfrastructureAsset` effect | pass | source-verified | `conditionPct: 100`, `failed:false`, inspection stamps, `withoutNoticeStamps`, ledger debit `repairs` / credit `cash` for `existing.repairCostCents` | 
| Construct-claim branch | pass with prerequisites | source-verified | finds a `status === 'complete'`, `operation === 'construct'` order whose `effectData.kind === 'construct_infrastructure'` and `effectData.assetId === assetId`; else `PRECONDITION_FAILED`; then `applyInfrastructureConstruction` |
| `applyInfrastructureConstruction` | pass | source-verified | `+CONSTRUCT_CONDITION_GAIN_PCT` (10), cap 100, idempotent on `lastConstructWorkOrderId`, once per `constructYearIndex`, clears `failed` when condition exceeds 20, posts no cash, emits `INFRASTRUCTURE_CONSTRUCTED` |
| Construct order creation | pass | source-verified | `createOperationWorkOrder`: `operation:'construct'` + `assetId` → `effectData: {kind:'construct_infrastructure', assetId, conditionGain: CONSTRUCT_CONDITION_GAIN_PCT}`; ignores caller `conditionGain` (published constant) |
| Construct work order completion mutates the asset | **fail** | source-verified | `engine/crop-operations.ts#applyFieldOperationCompletion` handles only `construct_structure`; `construct_infrastructure` returns state unchanged; completion notice is the generic `WORK_ORDER_COMPLETE` — DITCH-02 |
| Construct route reachable while failed | **fail** | source-verified | scheduler blocks the order on the blocked field — DITCH-01 |
| Idempotency | pass | source-verified | re-running the same work order returns `applied:false`, handler returns `PRECONDITION_FAILED` / `NO_CONSTRUCT_REMAINING`; a second direct repair is a no-op |
| No free condition on a failed job | pass | source-verified | `repair_infrastructure_asset` with a non-complete progress order (or a cancelled one) fails the `status === 'complete'` check; `applyInfrastructureConstruction` requires a work-order id present in state |
| `clearLinkedStorageFailure` | pass | source-verified | `engine/infrastructure-assets.ts` 1144–1173 sets `failed:false`, condition 100, inspection stamps; called from `tools/registry/machinery-repair.ts#repair_structure` |
| `applyStructureConstruction` | pass | source-verified | structures only: `engine/infrastructure-assets.ts` 1731–1840, called by `applyFieldOperationCompletion` |
| Ledger | pass | source-verified | direct repair posts one debit to `repairs`, credit `cash`; construct plan posts work-order fuel/operator costs and no repair cash; claim posts 0 |
| NAV | pass | source-verified | direct repair restores condition to 100 → NAV restored through the single pricer |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Direct repair tool | `repair_infrastructure_asset` → `repairInfrastructureAsset` (`engine/infrastructure-assets.ts` 1175–1234) | source-verified |
| Construct order | `start_work_order {operation:'construct', assetId}` → `createOperationWorkOrder` (`tools/registry-work-orders.ts` 833–880) | source-verified |
| Construct lifecycle | `activate_work_order` → scheduler progress → `applyFieldOperationCompletion` (no-op for `construct_infrastructure`) → `WORK_ORDER_COMPLETE` | source-verified |
| Claim step | `repair_infrastructure_asset {assetId, work_order_id}` → `applyInfrastructureConstruction` (1241–1332) | source-verified |
| Idempotency key | `lastConstructWorkOrderId` + `constructYearIndex` | source-verified |
| Persisted state | `conditionPct`, `failed`, `lastConstructWorkOrderId`, `lastConstructMachineId`, `constructYearIndex`, `lastInspected*`, `lastFailureNoticeYearIndex` (retained — DITCH-11) | source-verified |
| Observation | `get_infrastructure_status` shows condition/failed; `INFRASTRUCTURE_CONSTRUCTED` notice names the order and new condition | source-verified |
| Exact source symbols | `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyStructureConstruction`, `clearLinkedStorageFailure`, `CONSTRUCT_CONDITION_GAIN_PCT`, `STRUCTURE_FAILED_CONDITION_PCT` | source-verified |

## Evidence class

`source-verified`. No runtime probe was run.

