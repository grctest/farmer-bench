# 5. Build, repair and condition restoration

## Scope

Verify `repairInfrastructureAsset` sets condition to 100 and `failed:false`,
`clearLinkedStorageFailure` does the same for a linked asset,
`CONSTRUCT_CONDITION_GAIN_PCT = 10` and `applyStructureConstruction`
(idempotent on `lastConstructWorkOrderId`) restore condition from a real
`construct` work order, and that a failed job does not grant condition for free.

## Verdict

**Partially functional.** `repair_infrastructure_asset` restores a gate to
condition 100, clears `failed`, stamps the inspection date, posts the recorded
15,000c repair cost once, and refuses a no-op repair. `CONSTRUCT_CONDITION_GAIN_PCT`
is 10 and `applyInfrastructureConstruction` is idempotent on
`lastConstructWorkOrderId` and on `constructYearIndex`. The gap is that a
completed `construct_infrastructure` work order does **not** apply the gain at
completion (`applyFieldOperationCompletion` handles only `construct_structure`),
so the agent must make a second `repair_infrastructure_asset(work_order_id)`
call (GATE-05); the construct route is also unreachable from the opening fleet
(GATE-06). A failed/cancelled/unbound work order grants nothing (verified).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `repairInfrastructureAsset` restores condition 100 + `failed: false` | pass | source-verified | `infrastructure-assets.ts` 1175–1237: sets `conditionPct: 100`, `failed: false`, inspection stamps, drops notice stamps |
| No-op on a healthy asset | pass | source-verified | returns `state` when `failed !== true && conditionPct >= 100` (same guard in the registry handler → `PRECONDITION_FAILED`) |
| Repair cost posted once | pass | source-verified | `repairs` debit / `cash` credit `existing.repairCostCents` (15,000c for gate) at 1197–1212 |
| Registry repair validates cash/status | pass | source-verified | `registry/infrastructure.ts` 319–433: `UNKNOWN_ID`, `PRECONDITION_FAILED`, `INSUFFICIENT_CASH` before any write |
| `clearLinkedStorageFailure` clears a linked asset | pass (not gate) | source-verified | only linked `grain_bin`/`silo`/`flower_cooler` structures call it (`registry/machinery-repair.ts:639`) |
| `CONSTRUCT_CONDITION_GAIN_PCT = 10` | pass | source-verified | constant at `infrastructure-assets.ts:118`; work-order builder stamps 10 at `registry-work-orders.ts:876–880` and echoes caller `conditionGain` |
| `applyInfrastructureConstruction` idempotent | pass | source-verified | guards `lastConstructWorkOrderId === workOrderId`, `constructYearIndex === year`, `conditionPct >= 100` (1241–1298) |
| Construct work order binds to the asset | pass | source-verified | `registry/infrastructure.ts` 340–420 requires a `complete` `construct` order whose `effectData.kind === 'construct_infrastructure'` and `assetId === assetId`; otherwise `PRECONDITION_FAILED` |
| Failed job grants no condition | pass | source-verified | an incomplete/other-kind/unbound order is refused with no state change |
| Completed `construct_infrastructure` restores on completion | **fail** | source-verified | `applyFieldOperationCompletion` returns state unchanged unless `effectData.kind === 'construct_structure'` (`crop-operations.ts` 1653–1668) (GATE-05) |
| Construct reachable from opening fleet | **fail** | source-verified | no machine in `starting_fleet` has the `construct` capability; nearest construct machine is the skid loader at 3,000,000c new / 1,575,000c used (GATE-06) |
| One construct job clears `failed` | **partial** | source-verified | `restored = conditionPct > STRUCTURE_FAILED_CONDITION_PCT` (20); a failed gate at ≤10 stays failed after one +10 job (1274–1284) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `repair_infrastructure_asset` (`action: 'repair_infrastructure'`, domain `operations`, phase `M/A/E`, order 59.93) with optional `work_order_id`/`order_id`; `start_work_order operation=construct` builds the work order | source-verified |
| Exact schema | repair: hand-written `{ assetId, work_order_id?, order_id? }`, `additionalProperties: false`, required `assetId`; construct built by `createOperationWorkOrder` from `assetId`/`structureId` | source-verified |
| Availability predicate | phase `M/A/E`; no `available`/`prerequisite`; construct requires a fleet `construct` capability at dispatch (`machineCapabilityVerdict`) | source-verified |
| Dispatcher | validation → `invokeTool`; no external-labor gate on repair | source-verified |
| Handler | repair: `registry/infrastructure.ts` 319–433; construct binding check 340–375; calls `repairInfrastructureAsset` or `applyInfrastructureConstruction` | source-verified |
| Engine mutation | `repairInfrastructureAsset` (1175–1237) or `applyInfrastructureConstruction` (1241–1335); the construct job itself completes with no condition write (`crop-operations.ts:1653`) | source-verified |
| Scheduler/Night caller | `applyFieldOperationCompletion` is invoked at order completion in `scheduler/index.ts:2633`; no construct-infrastructure branch there | source-verified |
| Persisted state & invariants | `conditionPct`, `failed`, `lastInspected*`, `lastConstructWorkOrderId`, `lastConstructMachineId`, `constructYearIndex`; `assertInfrastructureState` | source-verified |
| Observation/alert | repair result `{ assetId, repaired: true, costCents }`; construct result `{ assetId, constructed: true, conditionPct, conditionGainApplied, costCents: 0 }`; `INFRASTRUCTURE_CONSTRUCTED` notice | source-verified |
| Ledger/NAV settlement | repair: `repairs` debit / `cash` credit 15,000c; construct: no cash; NAV restores via the condition write in `infrastructureAssetNavValueCents` | source-verified |
| Exact source symbols | `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `CONSTRUCT_CONDITION_GAIN_PCT`, `createOperationWorkOrder` | source-verified |

## Notes

- `clearLinkedStorageFailure` is the storage-structure path and correctly does
  nothing for a gate (no `infrastructureAssetId` link).
- The `construct` workflow for infrastructure is a two-call dance by design
  today (`start_work_order` → wait → `repair_infrastructure_asset` with the
  completed order id); GATE-05 proposes applying the gain at completion and
  keeping the explicit call idempotent.

