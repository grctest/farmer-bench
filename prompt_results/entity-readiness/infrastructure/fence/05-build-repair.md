# 5. Build, repair and condition restoration

## Scope

Verify `repairInfrastructureAsset` sets condition to 100 and `failed:false`,
`clearLinkedStorageFailure` does the same for a linked asset,
`CONSTRUCT_CONDITION_GAIN_PCT = 10` and `applyStructureConstruction`
(idempotent on `lastConstructWorkOrderId`) restore condition from a real
`construct` work order, and that a failed job does not grant condition for free.

## Verdict

**Partially functional.** The direct cash repair is complete and safe (condition
→ 100, `failed: false`, 15,000c `repairs`/`cash` posting, `NO_REPAIR_NEEDED` and
`INSUFFICIENT_CASH` guards before mutation). `CONSTRUCT_CONDITION_GAIN_PCT = 10`
is exact and `applyInfrastructureConstruction` is idempotent per work order and
per crop year. Two gaps: a completed `construct_infrastructure` work order
mutates nothing at completion and must be claimed by a second
`repair_infrastructure_asset(work_order_id=…)` call (FENCE-05), and the
construct route is unreachable with the opening fleet because it needs a
`construct`-capable machine (a 3,000,000c skid loader) that the standard
opening does not include (FENCE-06).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Direct repair tool | pass | source-verified | `repair_infrastructure_asset` (order 59.93, phase `M/A/E`, `registry/infrastructure.ts` 319–440); schema requires `assetId`, accepts `work_order_id`/`order_id` |
| Direct repair engine | pass | source-verified | `repairInfrastructureAsset` (`infrastructure-assets.ts` 1175–1240): `conditionPct: 100`, `failed: false`, `lastInspectedYearIndex/Day`, posts `repairCostCents` to `repairs`/`cash`, reruns `applyInfrastructureServiceDerates` |
| No-op guard | pass | source-verified | engine returns the same state when `failed !== true && conditionPct >= 100`; tool returns `PRECONDITION_FAILED { reason:'NO_REPAIR_NEEDED' }` |
| Cash guard | pass | source-verified | tool refuses `INSUFFICIENT_CASH` with `borrow_operating_line` before mutating; rejected repair mints no condition or cash |
| `clearLinkedStorageFailure` | pass (not fence) | source-verified | `infrastructure-assets.ts` 1144–1173 restores a linked bin/silo/cooler asset to 100; fence has no structure link |
| `CONSTRUCT_CONDITION_GAIN_PCT` | pass | source-verified | `infrastructure-assets.ts` 118 = 10 |
| Construct order creation | pass | source-verified | `createOperationWorkOrder` (`registry-work-orders.ts` 833–910) reads `assetId`, stamps `{ kind:'construct_infrastructure', assetId, conditionGain: 10 }`; caller `conditionGain` ignored |
| Construct completion | **fail** | source-verified | `applyFieldOperationCompletion` (`crop-operations.ts` 1645–1663) handles `construct_structure` only; `construct_infrastructure` is a no-op (FENCE-05) |
| Claim path | pass | source-verified | `repair_infrastructure_asset` with a completed, asset-bound construct id calls `applyInfrastructureConstruction` and charges 0 cash |
| Binding validation | pass | source-verified | order must be `status === 'complete'`, `operation === 'construct'`, `kind === 'construct_infrastructure'`, `assetId === assetId`; else `PRECONDITION_FAILED` |
| Idempotency | pass | source-verified | rejects repeated `workOrderId`, second gain in the same crop year (`constructYearIndex`), and condition ≥ 100 (`applied:false`) |
| Failed job grants nothing | pass | source-verified | only `status === 'complete'` passes; cancelled/failed orders cannot be claimed |
| `applyStructureConstruction` | pass (structures) | source-verified | `infrastructure-assets.ts` 1731–1864 for `construct_structure`; not the fence path |
| Construct reachable | **fail** | source-verified | `machineCapabilityVerdict` requires the bound machine's own catalog `capabilities` to include `'construct'` (`machine-capability.ts` 1110–1135); the opening `starting_fleet` has no constructor and a skid loader costs 3,000,000c (FENCE-06) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `repair_infrastructure_asset` (`action:'repair_infrastructure'`, domain `operations`, phase `M/A/E`, order 59.93); `start_work_order` operation `construct` (`scheduler`, M/A/E, order 10) | source-verified |
| Exact schema | repair: `{ type:'object', additionalProperties:false, properties:{ assetId, work_order_id, order_id }, required:['assetId'] }` plus `asset_id` alias; start_work_order: generated schema accepts `operation`, `assetId`/`asset_id`, `fieldId` | source-verified |
| Availability predicate | repair: phase `M/A/E`, no prerequisite, asset must exist; construct: phase `M/A/E`, needs an owned `construct`-capable machine at activation | source-verified |
| Dispatcher | `invokeTool` -> normalize -> validate -> handler; `work_order_id` is read via `stringArgAny` (camelCase alone is not read) | source-verified |
| Handler | `registry/infrastructure.ts` 319–440: validates the asset, validates the construct binding, checks `NO_REPAIR_NEEDED`/`INSUFFICIENT_CASH`, then calls `repairInfrastructureAsset` or `applyInfrastructureConstruction` | source-verified |
| Engine mutation | `repairInfrastructureAsset` (1175–1240) and `applyInfrastructureConstruction` (1241–1335) | source-verified |
| Scheduler/Night caller | scheduler completes the construct work order and calls `applyFieldOperationCompletion` (no asset mutation for `construct_infrastructure`) | source-verified |
| Persisted state & invariants | condition 100, `failed:false`, inspection stamps, `lastConstructWorkOrderId`, `constructYearIndex`; `assertInfrastructureState` validates condition and failure-date pairing | source-verified |
| Observation/alert | `INFRASTRUCTURE_CONSTRUCTED` notice from `applyInfrastructureConstruction`; `repair_infrastructure_asset` OK returns `repaired:true, costCents: 15000`; `get_infrastructure_status` then shows condition 100, `failed:false` | source-verified |
| Ledger/NAV settlement | direct repair posts `repairs` debit / `cash` credit 15,000c; NAV returns to the condition-100 basis (100,000c); construct claim posts no cash | source-verified |
| Exact source symbols | `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyStructureConstruction`, `clearLinkedStorageFailure`, `CONSTRUCT_CONDITION_GAIN_PCT` | source-verified |

## Notes

- A failed fence cannot be fully restored by one construct order: `+10` from a
  low condition leaves it failed while the condition is ≤ 20, and a second gain
  is refused in the same crop year (`constructYearIndex`).
- `applyInfrastructureConstruction` keeps the failure-notice suppression stamp
  (`lastFailureNoticeYearIndex`), unlike `repairInfrastructureAsset` which
  clears it. See FENCE-12.
- The construct route is optional for the entity; the 15,000c direct repair is
  the only route reachable without buying a loader.
