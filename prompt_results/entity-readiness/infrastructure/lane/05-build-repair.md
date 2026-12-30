# 05 — Build, repair and condition restoration

## Scope

Verify the paid repair, linked-storage repair, and the `construct` work-order repair path (10-point gain, idempotent, no free condition).

## Evidence matrix

| Gate | Public tool / path | Handler → engine | Persisted state | Ledger | Idempotency | Status | Evidence |
|---|---|---|---|---|---|---|---|
| Direct repair | `repair_infrastructure_asset {assetId}` (declared schema `assetId`, `work_order_id`, `order_id`) | `repairInfrastructureAsset` line 1175 | `conditionPct: 100`, `failed: false`, `lastInspected*` stamp | debit `repairs`, credit `cash` at recorded `repairCostCents` (15,000c for lane) | no-op when not failed and condition 100 → `PRECONDITION_FAILED NO_REPAIR_NEEDED` | **pass** | source-verified |
| Repair without cash | same | rejects with `INSUFFICIENT_CASH` before mutation | — | no charge | — | **pass** | source-verified |
| Linked storage | `clearLinkedStorageFailure` line 1144 | sets `conditionPct: 100`, `failed: false` for the linked asset | — | no second cash charge | — | **pass** | source-verified |
| Construct order creation | `start_work_order` `operation: 'construct'` + `assetId` | `registry-work-orders.ts#createOperationWorkOrder` line 876 | `effectData: {kind:'construct_infrastructure', assetId, conditionGain: 10}` | — | caller `conditionGain` ignored (published constant) | **pass** | source-verified |
| Construct completion | work order completes in scheduler | `crop-operations.ts#applyFieldOperationCompletion` ~1651 | **no mutation** — returns state unchanged for `construct_infrastructure` | — | — | **FAIL** — LANE-03 | source-verified |
| Construct claim | `repair_infrastructure_asset {assetId, work_order_id}` | handler lines 340–395 → `applyInfrastructureConstruction` line 1241 | requires `status === 'complete'` + `operation === 'construct'` + `effectData.kind === 'construct_infrastructure'` + `effectData.assetId === assetId`; +10 condition; clears `failed` when new condition > 20 | `costCents: 0` | `lastConstructWorkOrderId` + `constructYearIndex` prevent double gain | **pass** | source-verified |
| Failed job free condition | incomplete / unbound work order | `PRECONDITION_FAILED` (`no completed construct work order` / `not bound to this asset`) | none | none | — | **pass** | source-verified |
| Construct execution on blocked field | scheduler | `infrastructureBlocksField` pauses the construct order on the failed lane's own field | — | — | — | **FAIL** — LANE-04 | source-verified |

## Trace

1. Direct path: `repair_infrastructure_asset` validates the asset exists, rejects `NO_REPAIR_NEEDED` if healthy, rejects `INSUFFICIENT_CASH`, then `repairInfrastructureAsset` sets `conditionPct: 100`, `failed: false`, stamps `lastInspectedYearIndex/Day`, clears both notice stamps via `withoutNoticeStamps`, posts `repairs`/`cash` at `repairCostCents`, and returns `applyInfrastructureServiceDerates`.
2. Construct path: `createOperationWorkOrder` with `assetId` validates the asset, chooses `fieldId = asset.fieldId ?? first trafficable`, and stores `{kind:'construct_infrastructure', assetId, conditionGain: 10}` (caller `conditionGain` is ignored).
3. At completion `applyFieldOperationCompletion` returns unchanged for this effect kind (LANE-03): the gain only lands when the agent also calls `repair_infrastructure_asset(assetId, work_order_id)`, which is not hinted by the completion notice.
4. The claim branch rejects a work order that is not `complete` or not bound to the asset, so a failed job cannot mint condition. When valid, `applyInfrastructureConstruction` adds `CONSTRUCT_CONDITION_GAIN_PCT = 10` (capped at 100), sets `constructYearIndex`, `lastConstructWorkOrderId`, and clears `failed` only when the resulting condition exceeds `STRUCTURE_FAILED_CONDITION_PCT = 20`.
5. But the construct order inherits the failed lane's field and is paused by `infrastructureBlocksField` (LANE-04), so only the direct cash repair is reachable for a field-scoped failed lane.
6. Idempotency: `constructYearIndex === clock.yearIndex`, `lastConstructWorkOrderId === workOrderId`, or `conditionPct >= 100` → `applied:false`.
7. `applyInfrastructureConstruction` keeps `lastFailureNoticeYearIndex` (LANE-09).

## Findings

- **LANE-03 (High):** `construct_infrastructure` completion is inert.
- **LANE-04 (Medium):** the construct order is paused by the failed lane it is meant to repair.
- **LANE-09 (Low):** construct repair keeps the same-year failure-notice suppression stamp.

## Verdict

- **Partially functional** — paid repair and the claim path are correct and idempotent; the advertised construct loop is dead at completion and deadlocked behind the block.
- Evidence class: `source-verified`; `runtime-probed`: none.
