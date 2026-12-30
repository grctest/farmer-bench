# 5. Build, repair and condition restoration

## Scope

Verify `repairInfrastructureAsset` restores condition 100 and `failed:false`,
`clearLinkedStorageFailure` does the same for a linked asset, `CONSTRUCT_CONDITION_GAIN_PCT = 10`
and the construct-work-order path restore condition, idempotency holds, and a failed/uncompleted
job grants no condition.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Cash repair restores 100 / not failed | `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` | pass | source-verified |
| Repair charges recorded `repairCostCents` once | `repairInfrastructureAsset` posts one `repairs`/`cash` entry; handler refuses when no repair is needed or cash is short | pass | source-verified |
| Linked storage repair clears asset failure | `src/farmbench/engine/infrastructure-assets.ts#clearLinkedStorageFailure` called from `src/farmbench/tools/registry/machinery-repair.ts` on `repair_structure` | pass | source-verified |
| `CONSTRUCT_CONDITION_GAIN_PCT = 10` | `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` | pass | source-verified |
| Construct work order binds the asset | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` requires `assetId`, writes `effectData.kind:'construct_infrastructure'` and `conditionGain:10` | pass | source-verified |
| Completion applies condition | `repair_infrastructure_asset` with `work_order_id` calls `applyInfrastructureConstruction` (only when order is `complete`, `operation:'construct'`, and bound to the asset) | pass | source-verified |
| Idempotent on work order id / one gain per year | `applyInfrastructureConstruction` checks `lastConstructWorkOrderId` and `constructYearIndex` | pass | source-verified |
| No free condition from a failed/uncompleted job | handler requires `candidate.status === 'complete'`; no completion hook applies `construct_infrastructure` on a failed job | pass | source-verified |
| Structure path equivalent | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` is for `construct_structure` (barns/sheds/coolers), not the generator asset | note | source-verified |
| Restored generator re-enables power | `generatorInfrastructureFactor` returns 1 after condition > 20 and `failed:false` | pass (caveat F-GEN-02) | source-verified |

## End-to-end trace

### Cash repair

- **Public tool/action:** `repair_infrastructure_asset` (`domain: operations`,
  `action: repair_infrastructure`, phase M/A/E). Input schema:
  `{assetId, work_order_id, order_id}` with `required:['assetId']`; aliases `asset_id` and
  `work_order_id`/`order_id`.
- **Availability:** always registered. Handler checks asset existence, `NO_REPAIR_NEEDED` when
  already healthy, and `INSUFFICIENT_CASH` before posting.
- **Handler:** `src/farmbench/tools/registry/infrastructure.ts` entry at order 59.93.
- **Engine mutation:** `repairInfrastructureAsset(state, assetId, clock)` sets
  `conditionPct:100`, `failed:false`, stamps `lastInspectedYearIndex/Day`, clears notice stamps,
  and posts `repairCostCents` (15% of registration = 15,000c for a generator) once.
- **Night caller:** none; this is a synchronous mutation. The repaired state is picked up by the
  power gate on the next `powerAvailable`/`powerUsable` read.
- **Persisted state / invariants:** `InfrastructureAssetState`; `assertInfrastructureState`
  remains valid (failure dates may linger; only required when `failed === true`).
- **Observation / alert:** `get_infrastructure_status` immediately shows condition 100,
  `failed:false`, `enablingTool:null` when not overdue; asset watch shows `ok`.
- **Ledger / NAV:** one `repairs` debit, one `cash` credit; NAV recomputes from `basis × 100/100`
  with no failed haircut, so the write-down is restored.

### Construct work order

- **Public tool/action:** `start_work_order` (operation `construct`) with `assetId` (or `asset_id`).
  `createOperationWorkOrder` validates the asset exists, sets `fieldId` from the asset or first
  trafficable field, and records `effectData {kind:'construct_infrastructure', assetId, conditionGain:10}`.
- **Completion:** the scheduler completes the order; `applyFieldOperationCompletion` intentionally
  returns the state unchanged for `construct_infrastructure`. The agent must then call
  `repair_infrastructure_asset` with `work_order_id`.
- **Engine mutation:** `applyInfrastructureConstruction` adds 10 points (cap 100), rejects when
  `conditionPct >= 100`, `lastConstructWorkOrderId` matches, or `constructYearIndex` equals the
  current year, and clears `failed` only when the resulting condition exceeds the 20% threshold.
  It posts no cash.
- **Observation:** emits `INFRASTRUCTURE_CONSTRUCTED` notice. The tool returns
  `conditionGainApplied` and `conditionPct`.
- **Ledger / NAV:** no ledger entry; NAV follows the restored condition.

## Finding interplay

- F-GEN-02: neither repair path calls `applyPowerAvailabilityBucket`. With
  `runConfig.enablePowerAvailabilityBucket`, repairing a failed generator while `gridUp === false`
  leaves `availabilityFactor` stale, and the dispatcher's `assertStateInvariants` rejects the call
  (F-GEN-02).
- A failed generator at condition 0 needs at least 3 construct jobs in 3 separate years to reach
  30% and clear `failed` (10/year cap), while cash repair clears it at once for 15,000c. That is
  intentional cost/pacing, not a bug.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | pass for condition/failed, except F-GEN-02 stale availabilityFactor on opt-in runs |
| Observable/recoverable | pass — both `repair_infrastructure_asset` and construct→repair are named |
| Settled/durable | pass — one repair cash posting |
| Repeatable/economical | pass for repair; second-year construct blocked by annual cap |

## Status

**Partially functional.** Construction/repair state transitions are implemented and idempotent; the
opt-in power-bucket refresh gap (F-GEN-02) can reject the repair path during an outage.

**Evidence class:** `source-verified`. **Runtime probe:** none.
