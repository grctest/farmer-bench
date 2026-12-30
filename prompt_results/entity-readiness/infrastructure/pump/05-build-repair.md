# 5. Build, repair and condition restoration

## Scope

Verify `repairInfrastructureAsset` sets condition to 100 and `failed:false`,
`clearLinkedStorageFailure` does the same for a linked asset,
`CONSTRUCT_CONDITION_GAIN_PCT = 10` and `applyStructureConstruction`
(idempotent on `lastConstructWorkOrderId`) restore condition from a real
`construct` work order, and that a failed job does not grant condition for
free.

## Verdict

**Partially functional.** Direct repair is live, priced, idempotent on healthy
assets, and restores condition 100 / clears `failed`. The construct path
(`applyInfrastructureConstruction`, the pump-appropriate sibling of
`applyStructureConstruction`) applies exactly a 10-point gain once per work
order and once per crop year, with no cash. However the construct route is
unreachable with the opening fleet and a completed `construct_infrastructure`
order is inert until a second `repair_infrastructure_asset` call (PUMP-06).
`clearLinkedStorageFailure` is bin/silo/cooler-only and does not apply to a
pump.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Direct repair | pass | source-verified | `repairInfrastructureAsset` (`infrastructure-assets.ts` 1175–1237): no-op when healthy (`failed !== true && conditionPct >= 100`), else condition 100, `failed:false`, stamps inspection date, posts `repairCostCents` to `repairs`/`cash` |
| Repair cost | pass | source-verified | registered pump repair cost `= round(100,000 × 0.15) = 15,000c` (`registry/infrastructure.ts` 236) |
| Repair refuses when broke | pass | source-verified | handler returns `INSUFFICIENT_CASH` with `borrow_operating_line` before calling the engine (361–375) |
| Repair handler | pass | source-verified | `registry/infrastructure.ts` 319–424: `UNKNOWN_ID`, `PRECONDITION_FAILED` for `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, then `repairInfrastructureAsset` |
| Construct gain constant | pass | source-verified | `CONSTRUCT_CONDITION_GAIN_PCT = 10` (`infrastructure-assets.ts` 118) |
| Construct order creation | pass | source-verified | `createOperationWorkOrder` sets `kind:'construct_infrastructure'`, `assetId`, published `conditionGain` (`registry-work-orders.ts` 851–907); rejects unknown asset and a construct with no structure/asset id (909–920) |
| Construct completion | **partial** | source-verified | `applyFieldOperationCompletion` handles `construct_structure` only; for `construct_infrastructure` it returns `state` unchanged (`crop-operations.ts` 1649–1663). The gain is applied only by a second `repair_infrastructure_asset` call with the completed order id (`registry/infrastructure.ts` 339–390) |
| Construct idempotency | pass | source-verified | `applyInfrastructureConstruction` skips on `lastConstructWorkOrderId === workOrderId`, `constructYearIndex === clock.yearIndex`, or condition ≥ 100 (1249–1260) |
| Construct binds qualified machine | pass (reachability caveat) | source-verified | `machineCapabilityVerdict` checks `construct` capability and attribute binding (`machine-capability.ts` 425–500); opening fleet has no construct-capable machine, only `skid_loader` 3,000,000c / `skid_loader_bucket` 150,000c |
| Failed job grants no gain | pass | source-verified | only a `status === 'complete'` construct order bound to the asset is accepted (`registry/infrastructure.ts` 346–360); a failed/pending order returns `PRECONDITION_FAILED` and no condition change |
| `clearLinkedStorageFailure` | n/a for pump | source-verified | clears the failed stamp of a bin/silo/cooler asset linked to a restored structure (1144–1173); a pump is not linked to a structure |
| `applyStructureConstruction` (structure path) | pass / separate | source-verified | `infrastructure-assets.ts` 1731–1864; idempotent on `lastConstructWorkOrderId`, applies at completion in `applyFieldOperationCompletion` |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `repair_infrastructure_asset` (phase `M/A/E`, order 59.93); `create_work_order` operation `construct` with `assetId`; `dispose_infrastructure_asset` (order 61) | source-verified |
| Exact schema | repair: `{ assetId, work_order_id?, order_id? }`, `required:['assetId']`; `REQUIRED_TOOL_ARGS` admits `assetId`/`asset_id` | source-verified |
| Availability predicate | phase `M/A/E`; no cash/capacity prerequisite beyond `INSUFFICIENT_CASH` | source-verified |
| Dispatcher | `normalizeToolArgKeys` mirrors `asset_id`→`assetId`, `work_order_id`→`workOrderId`; `validateToolArgs` enforces the schema | source-verified |
| Handler | repair handler (`registry/infrastructure.ts` 319–424); construct creation (`registry-work-orders.ts` 833–920); completion dispatch (`crop-operations.ts` 1647–1663) | source-verified |
| Engine mutation | `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyStructureConstruction` | source-verified |
| Scheduler/Night caller | no Night repair; construction job advances through the scheduler work-order lifecycle | source-verified |
| Persisted state & invariants | `conditionPct`, `failed`, `lastInspectedYearIndex`/`Day`, `lastConstructWorkOrderId`, `constructYearIndex`, `lastConstructMachineId`; validated by `assertInfrastructureState` | source-verified |
| Observation/alert | `INFRASTRUCTURE_CONSTRUCTED` notice on a successful construct application (`infrastructure-assets.ts` 1310–1325); status/enabling tool flips back to `inspect_infrastructure_asset`/healthy read after repair | source-verified |
| Ledger/NAV settlement | direct repair posts `repairs` debit / `cash` credit of `repairCostCents`; construct posts no cash and lifts NAV via condition | source-verified |
| Exact source symbols | `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyStructureConstruction`, `clearLinkedStorageFailure`, `CONSTRUCT_CONDITION_GAIN_PCT`, `CONSTRUCT_CONDITION_GAIN_PCT` consumers | source-verified |

## Notes

- `applyInfrastructureConstruction` restores `failed` only indirectly: if
  `conditionPct` rises above `STRUCTURE_FAILED_CONDITION_PCT` (20) the failure
  stamps are dropped; if it stays ≤ 20 the failure is re-stamped with the
  current clock. A single 10-point construct cannot lift a pump from ≤ 20% to a
  healthy state, which is the intended gradual repair.
- `constructYearIndex` caps one construct gain per crop year, so a badly failed
  pump (condition 20) needs multiple years or a paid direct repair to get back
  to 100.

