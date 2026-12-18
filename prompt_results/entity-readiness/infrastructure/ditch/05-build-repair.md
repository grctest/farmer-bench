# Stage 5: Build, repair and condition restoration

**Stage verdict: Fully functional (source-verified).** No runtime probe was performed.

## Persona / frame

Seed `ditch-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Repair path A: paid `repair_infrastructure_asset`. Path B: a completed `construct_infrastructure` work order plus `repair_infrastructure_asset` with its `work_order_id`.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `repair_infrastructure_asset` and the `construct` work-order tool are registered once, provider-visible. |
| Reachable | PASS | Known asset; cash ≥ repair cost, or a completed construct work order bound to the asset. |
| Executed | PASS | Handler routes to `repairInfrastructureAsset` or `applyInfrastructureConstruction`. |
| Effective | PASS | Condition → 100 / +10, `failed:false`, notice stamps cleared; service derate refreshed. |
| Observable and recoverable | PASS | `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED` (with binding reason) are specific and non-destructive. |
| Settled and durable | PASS | Repair posts the recorded cost once; idempotency stamp prevents double gain. |
| Repeatable and economical | Not re-probed | No fixed-seed run executed. |

## Complete trace

- **Public tool / action + schema.** `repair_infrastructure_asset` / `action: 'repair_infrastructure'`, phase `M/A/E`, at `tools/registry/infrastructure.ts:301`; reads `assetId`, `work_order_id`/`order_id`. `construct` work orders created through the scheduler group (`createOperationWorkOrder`, `tools/registry-work-orders.ts:822`) with `assetId`/`structureId`.
- **Registration / availability predicate.** Registered once; accepted aliases `work_order_id`/`order_id` admitted by schema (`normalizeToolArgKeys` mirrors snake/camel).
- **Handler.** `tools/registry/infrastructure.ts:307–412`: unknown asset → `UNKNOWN_ID`; with a `work_order_id`, require a `complete` `construct` work order whose `effectData.kind === 'construct_infrastructure'` and `assetId` matches, else `PRECONDITION_FAILED` (lines 316–344); call `applyInfrastructureConstruction` (345); otherwise guard `NO_REPAIR_NEEDED`/`INSUFFICIENT_CASH` and call `repairInfrastructureAsset` (377–395).
- **Engine mutation.**
  - `engine/infrastructure-assets.ts#repairInfrastructureAsset` (1003): `conditionPct:100`, `failed:false`, inspection stamps set, `withoutNoticeStamps` clears notice stamps (1015–1025); posts `repairs` debit / `cash` credit of `repairCostCents` (1028–1047); `applyInfrastructureServiceDerates` (1048).
  - `engine/infrastructure-assets.ts#applyInfrastructureConstruction` (1066): idempotent on `lastConstructWorkOrderId` (1085); `conditionPct = min(100, conditionPct + CONSTRUCT_CONDITION_GAIN_PCT)` (1095–1098, gain 10 from line 111); strips failure stamps if condition rises above `STRUCTURE_FAILED_CONDITION_PCT` (1099–1120); emits `INFRASTRUCTURE_CONSTRUCTED` (1133–1146); posts no cash here.
  - `engine/infrastructure-assets.ts#applyStructureConstruction` (1540) is the parallel structure authority, also idempotent on `lastConstructWorkOrderId` (1571) and recomputing resale on the storm-damage basis.
  - `clearLinkedStorageFailure` (975) restores a linked bin/silo/cooler asset to condition 100 / `failed:false` with no second charge (storage-specific, out of ditch scope).
  - `createOperationWorkOrder` (registry-work-orders.ts:843–868) binds `construct` to a known asset id with effect `{kind:'construct_infrastructure', assetId, conditionGain: CONSTRUCT_CONDITION_GAIN_PCT}`; a caller `conditionGain` is ignored. Work-order costs post through `postWorkOrderCosts` (scheduler/index.ts:2127).
- **Scheduler / Night caller.** `runScheduler` settles completed construct work orders; the condition gain is applied by the tool handler when the agent calls repair with the completed `work_order_id`.
- **Persisted state and invariants.** Asset stamps `lastConstructWorkOrderId`/`lastConstructMachineId`; `assertInfrastructureState` validates asset state.
- **Observation / alert.** Status tool reports `enablingTool: repair_infrastructure_asset` for a failed/overdue ditch; construct emits `INFRASTRUCTURE_CONSTRUCTED`.
- **Ledger / NAV settlement.** Paid repair posts cost once; construct posts no second cash charge; NAV restored through condition (Stage 9).
- **Evidence class.** source-verified.

## Entity-specific checks (ditch)

- `repairInfrastructureAsset` sets condition 100 and `failed:false`; `CONSTRUCT_CONDITION_GAIN_PCT = 10`; `applyInfrastructureConstruction` is idempotent on `lastConstructWorkOrderId`.
- A construct work order is keyed by `assetId` and binding is validated in the tool handler (`constructEffect.assetId === assetId`); a failed/missing job cannot grant condition — `PRECONDITION_FAILED` with reason and `NO_CONSTRUCT_REMAINING` on a repeat.
- A rejected repair mints no condition or cash: all rejection branches return the original `state`.

## Resolved since prior audit

- Confirmed current: construct work orders are `construct_infrastructure` keyed by `assetId` with binding validated in `tools/registry/infrastructure.ts:316–345`. No new finding.

## Findings

- No stage-specific finding. Work-order completion → condition restoration through the dispatcher was not runtime-probed.

Back to the [pack index](README.md).
