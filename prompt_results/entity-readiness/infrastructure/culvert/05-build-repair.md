# 5. Build, repair and condition restoration

## Scope

Verify `repairInfrastructureAsset` sets condition to 100 and `failed:false`,
`clearLinkedStorageFailure` does the same for a linked asset,
`CONSTRUCT_CONDITION_GAIN_PCT = 10` and `applyStructureConstruction`
(idempotent on `lastConstructWorkOrderId`) restore condition from a real
`construct` work order, and that a failed job does not grant condition for free.

## Verdict

**Partially functional.** Direct repair (15,000c) restores condition 100 and
clears the failure; `clearLinkedStorageFailure` restores a linked storage
asset; `applyInfrastructureConstruction` is idempotent and awards exactly 10
points per year from a real completed construct order; a failed/cancelled order
awards nothing. The advertised construct path is blocked by the failed culvert
itself (CULVERT-02), its completion does not mutate the asset (CULVERT-03),
and a construct-repair leaves a same-year notice-suppression stamp
(CULVERT-12).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Direct repair tool | pass | source-verified | `repair_infrastructure_asset` (`registry/infrastructure.ts` 319–440), phase `M/A/E`; schema requires `assetId`, accepts `work_order_id` / `order_id` |
| Direct repair engine | pass | source-verified | `repairInfrastructureAsset` (`infrastructure-assets.ts` 1175–1240): sets `conditionPct: 100`, `failed: false`, `lastInspectedYearIndex/Day`, posts `repairCostCents` (15,000c) to `repairs` / `cash`, runs `applyInfrastructureServiceDerates` |
| No-op guard | pass | source-verified | returns the same state when `failed !== true && conditionPct >= 100`; the tool returns `PRECONDITION_FAILED { reason: 'NO_REPAIR_NEEDED' }` |
| Cash guard | pass | source-verified | tool refuses with `INSUFFICIENT_CASH` + `borrow_operating_line` before any state mutation; a rejected repair mints no condition/cash |
| `clearLinkedStorageFailure` | pass (not culvert) | source-verified | `infrastructure-assets.ts` 1144–1173: clears `failed`, sets 100, preserves notice stamps; linked to grain bin/silo/cooler structures, not a culvert |
| `CONSTRUCT_CONDITION_GAIN_PCT` | pass | source-verified | `infrastructure-assets.ts` 118 = 10 |
| Construct order creation | pass | source-verified | `createOperationWorkOrder` (`registry-work-orders.ts` 851–880) stamps `kind: 'construct_infrastructure'`, `assetId`, and `conditionGain: CONSTRUCT_CONDITION_GAIN_PCT` (caller gain ignored) |
| Construct completion applies | **fail** | source-verified | `applyFieldOperationCompletion` handles `construct_structure` only (`crop-operations.ts` 1654–1663); `construct_infrastructure` mutates nothing at completion (CULVERT-03) |
| Claim-call path | pass | source-verified | `repair_infrastructure_asset` with a completed, asset-bound `construct` work order calls `applyInfrastructureConstruction` and charges 0 cash |
| Binding validation | pass | source-verified | order must be `status === 'complete'`, `operation === 'construct'`, `effectData.kind === 'construct_infrastructure'`, `effectData.assetId === assetId`; otherwise `PRECONDITION_FAILED` |
| Idempotency | pass | source-verified | `applyInfrastructureConstruction` rejects a repeated `workOrderId`, a second gain in the same calendar year (`constructYearIndex`), and condition ≥ 100 (`applied: false` → `PRECONDITION_FAILED { reason: 'NO_CONSTRUCT_REMAINING' }`) |
| Failed job grants nothing | pass | source-verified | only a `complete` order passes the binding check; failed/cancelled orders cannot be claimed |
| `applyStructureConstruction` (structure) | pass | source-verified | `infrastructure-assets.ts` 1731–1864: same `CONSTRUCT_CONDITION_GAIN_PCT` path for structures; idempotent on `lastConstructWorkOrderId`, `constructYearIndex`, condition 100 |
| Construct path reachable | **fail** | source-verified | the failed culvert blocks the field so a `construct` order pauses before completion (CULVERT-02) |
| Notice stamp handling | partial | source-verified | `repairInfrastructureAsset` clears notice stamps; `applyInfrastructureConstruction` keeps `lastFailureNoticeYearIndex` (CULVERT-12) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `repair_infrastructure_asset` (`action: 'repair_infrastructure'`, domain `operations`, phase `M/A/E`, order 59.93); `start_work_order` operation `construct` (order in registry-work-orders) | source-verified |
| Exact schema | repair: hand-written `{ type:'object', additionalProperties:false, properties:{ assetId:{type:'string'}, work_order_id:{type:'string'}, order_id:{type:'string'} }, required:['assetId'] }`; required-alternative group adds `asset_id` | source-verified |
| Availability predicate | phase M/A/E, no prerequisite; repair needs the asset to exist and either a failed/worn condition or a completed bound construct order | source-verified |
| Dispatcher | `invokeTool` → normalize → validate → handler; `work_order_id` / `order_id` are read via `stringArgAny` (camelCase `workOrderId` alone is not read) | source-verified |
| Handler | `registry/infrastructure.ts` 319–440: validates asset, validates construct binding when a work order id is supplied, checks `NO_REPAIR_NEEDED` and `INSUFFICIENT_CASH`, then calls `repairInfrastructureAsset` | source-verified |
| Engine mutation | `repairInfrastructureAsset` (1175–1240) and `applyInfrastructureConstruction` (1241–1335) | source-verified |
| Scheduler/Night caller | scheduler completes the construct work order and calls `applyFieldOperationCompletion` (no asset mutation for infrastructure) | source-verified |
| Persisted state & invariants | condition 100, `failed: false`, inspection stamps, `lastConstructWorkOrderId`, `constructYearIndex`; `assertInfrastructureState` validates condition and failure-date pairing | source-verified |
| Observation/alert | `INFRASTRUCTURE_CONSTRUCTED` notice from `applyInfrastructureConstruction`; `repair_infrastructure_asset` OK returns `repaired:true`, `costCents: 15000`; `get_infrastructure_status` then shows condition 100, `failed:false` | source-verified |
| Ledger/NAV | direct repair posts `repairs` debit / `cash` credit 15,000c; NAV returns to the condition-100 basis (100,000c) | source-verified |
| Exact source symbols | `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyStructureConstruction`, `clearLinkedStorageFailure`, `CONSTRUCT_CONDITION_GAIN_PCT` | source-verified |

## Notes

- `applyInfrastructureConstruction` allows only one construct gain per asset
  per calendar year (`constructYearIndex === clock.yearIndex` guard). A second
  completed work order in the same year returns
  `PRECONDITION_FAILED { reason: 'NO_CONSTRUCT_REMAINING' }`, even though the
  work order cost was already spent.
- Construct repair only adds 10 condition points and clears `failed` when the
  new condition exceeds `STRUCTURE_FAILED_CONDITION_PCT` (20). A culvert
  damaged below 10 that gets only +10 stays failed.
- There is no "sale" or build path for a culvert other than
  `register_infrastructure_asset`; the culvert is not a `state.structures` entry,
  so `repair_structure` does not apply.
