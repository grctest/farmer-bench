# 5. Build, repair and condition restoration

## Scope

Verify `repairInfrastructureAsset` sets condition to 100 and `failed:false`,
`clearLinkedStorageFailure` does the same for a linked asset,
`CONSTRUCT_CONDITION_GAIN_PCT = 10` and `applyStructureConstruction` (idempotent
on `lastConstructWorkOrderId`) restore condition from a real `construct` work
order, and that a failed job does not grant condition for free.

## Verdict

**Partially functional.** Direct repair (`repair_infrastructure_asset`) is live,
charges the recorded 15,000c, sets condition 100/`failed:false`, and is
idempotent/destructive-safe. The `construct` path is broken in two ways: a
failed field-scoped entrance blocks the construct work order placed on that
field (FE-02), and completion of a `construct_infrastructure` order mutates
nothing until a second `repair_infrastructure_asset { assetId, work_order_id }`
call (FE-03). A failed/cancelled job grants no condition, and the work-order
binding is validated so a construct order cannot be bound to a different asset.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Direct repair tool | pass | source-verified | `repair_infrastructure_asset`, order 59.93, phase `M/A/E` (`registry/infrastructure.ts` 319–444); schema admits `assetId`, `work_order_id`, `order_id` |
| Repair preconditions | pass | source-verified | refuses `NO_REPAIR_NEEDED` when `failed !== true && conditionPct >= 100`; refuses `INSUFFICIENT_CASH` with `enablingTool: 'borrow_operating_line'`; refuses `UNKNOWN_ID`; all return original state |
| Repair mutation | pass | source-verified | `repairInfrastructureAsset` (1175–1238): `conditionPct: 100`, `failed: false`, `lastInspectedYearIndex/Day`, clears notice stamps, posts `Debit repairs / Credit cash` at `existing.repairCostCents`, `applyInfrastructureServiceDerates` |
| Repair cost | pass | source-verified | recorded at registration: `Math.max(1, round(100_000 × 0.15)) = 15,000`c |
| Linked storage clear | pass | source-verified | `clearLinkedStorageFailure` (1144–1172) sets `failed:false`, `conditionPct:100`, clears notice stamps for a structure-linked asset; no second cash charge |
| Construct gain constant | pass | source-verified | `CONSTRUCT_CONDITION_GAIN_PCT = 10` (`infrastructure-assets.ts` 118) |
| Construct order creation | pass | source-verified | `createOperationWorkOrder` (`registry-work-orders.ts` ~851–905) accepts `assetId` / `asset_id`, validates the asset exists (`UNKNOWN_ASSET`), creates `{ kind: 'construct_infrastructure', assetId, conditionGain: 10 }`; caller `conditionGain` is ignored |
| Construct order reachability | **fail** | source-verified | a failed field-scoped entrance blocks its own construct order: the order is placed on `asset.fieldId`, and the scheduler blocks every order on that field (FE-02) |
| Construct completion mutation | **fail** | source-verified | `applyFieldOperationCompletion` (`crop-operations.ts` 1653–1663) handles only `construct_structure`; `applyInfrastructureConstruction` is called only by the repair handler with `work_order_id` (FE-03) |
| Construct idempotency | pass | source-verified | `applyInfrastructureConstruction` no-ops when `lastConstructWorkOrderId === workOrderId`, `constructYearIndex === year`, or condition ≥ 100; `CONSTRUCT_CONDITION_GAIN_PCT` applied once |
| Binding check | pass | source-verified | handler requires a `complete` `construct` order whose `effectData.kind === 'construct_infrastructure'` and `assetId` matches; otherwise `PRECONDITION_FAILED` with `enablingTool: 'start_work_order'` |
| Failed job grants nothing | pass | source-verified | only `complete` orders can be claimed; `applyInfrastructureConstruction` is never called from the failure path |
| Settled/durable | pass | source-verified | repair/construction persist condition, failure flag, construct stamp; invariant allows `lastConstructWorkOrderId` |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `repair_infrastructure_asset` (`action: 'repair_infrastructure'`, phase `M/A/E`, order 59.93); `start_work_order` (`operation: 'construct'`, `assetId`); `get_infrastructure_status` | source-verified |
| Exact schema | repair: `{ assetId: string, work_order_id?: string, order_id?: string }`, `required: ['assetId']`, `additionalProperties: false`; construct: common work-order keys + `assetId`/`asset_id` | source-verified |
| Handler (repair) | `registry/infrastructure.ts` 319–444: with `work_order_id`, validates the completed construct order binding and calls `applyInfrastructureConstruction` (cost 0); without it, repairs directly and posts cash | source-verified |
| Engine mutations | `repairInfrastructureAsset` (1175–1238), `applyInfrastructureConstruction` (1241–1335), `clearLinkedStorageFailure` (1144–1172) | source-verified |
| Scheduler/Night caller | construct order dispatched/completed by `runScheduler`; completion calls `applyFieldOperationCompletion`, which ignores `construct_infrastructure` (FE-03) | source-verified |
| Persisted state & invariants | `conditionPct`, `failed`, `failedYearIndex/Day`, `lastInspected*`, `lastConstructWorkOrderId`, `lastConstructMachineId`, `constructYearIndex` | source-verified |
| Observation/alert | `INFRASTRUCTURE_CONSTRUCTED` notice on construct apply; asset watch enabling tool switches from `repair_infrastructure_asset` to `get_infrastructure_status` once healthy | source-verified |
| Ledger/NAV | direct repair posts `repairCostCents` to `repairs`/cash; construct repair posts no cash at claim (the order paid labour/fuel); NAV is restored by condition and failure clearing (stage 09) | source-verified |
| Exact source symbols | `repairInfrastructureAsset`, `clearLinkedStorageFailure`, `applyInfrastructureConstruction`, `CONSTRUCT_CONDITION_GAIN_PCT`, `createOperationWorkOrder`, `applyFieldOperationCompletion` | source-verified |

## Notes

- `repairInfrastructureAsset` is idempotent in the sense that a healthy,
  condition-100 asset returns the same state; the handler refuses with
  `NO_REPAIR_NEEDED` before the engine call.
- A rejected repair (`INSUFFICIENT_CASH`, `UNKNOWN_ID`, `PRECONDITION_FAILED`,
  `NO_REPAIR_NEEDED`) returns `state` unchanged, so no condition is minted and
  no cash moves.
- `applyInfrastructureConstruction` refuses a second gain in the same crop year
  (`constructYearIndex`) even across two distinct work orders; one `construct`
  job per asset per year.

## Evidence class

`source-verified`. No runtime probe was run.
