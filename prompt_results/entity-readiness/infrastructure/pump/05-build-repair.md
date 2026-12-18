# Stage 5: Build, repair and condition restoration

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_infrastructure_asset` and `start_work_order (construct)` registered once with complete schemas |
| Reachable | PASS | `operations`/`scheduler` domains, `M/A/E`; cash or a completed bound construct work order required |
| Executed | PASS | handler validates the work-order binding before applying construction; cash path posts one repair entry |
| Effective | PASS | cash repair restores condition 100 and clears `failed`; construct job adds the published 10 points, idempotently |
| Observable and recoverable | PASS | `PRECONDITION_FAILED` / `INSUFFICIENT_CASH` / `NO_CONSTRUCT_REMAINING` are specific and leave the asset intact |
| Settled and durable | PASS | repair posts once through the ledger, clears notice stamps, re-derives service derates |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action + schema:** `repair_infrastructure_asset` (`phase:'M/A/E'`, required `assetId`/`asset_id`, optional `work_order_id`/`order_id`) in `src/farmbench/tools/registry/infrastructure.ts#...` (lines 298–414); `start_work_order` construct in `src/farmbench/tools/registry/scheduler.ts#...` (lines 338–384) with a closed schema admitting `assetId` via `COMMON_TOOL_ARG_KEYS`.
- **Availability predicate:** handler rejects a missing work order binding, insufficient cash, or `NO_REPAIR_NEEDED` without mutating state.
- **Handler:** for a supplied `workOrderId`, requires an order with `status === 'complete'`, `operation === 'construct'` and `effectData.kind === 'construct_infrastructure' && assetId === assetId` (lines 316–344), then calls `applyInfrastructureConstruction`; otherwise requires cash ≥ `repairCostCents` and calls `repairInfrastructureAsset` (lines 377–404).
- **Engine mutation:** `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` (lines 1002–1060) sets `conditionPct:100`, `failed:false`, `lastInspected*`, clears notice stamps, posts one `repairs`/`cash` entry and re-derives derates. `#applyInfrastructureConstruction` (lines 1066–1152) adds `CONSTRUCT_CONDITION_GAIN_PCT = 10`, is idempotent on `lastConstructWorkOrderId`, refuses `conditionPct >= 100`, and clears `failed` once condition rises above `STRUCTURE_FAILED_CONDITION_PCT`.
- **Scheduler/Night caller:** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (lines 843–869) creates `construct_infrastructure` keyed by `assetId` with the engine-owned 10-point gain; caller `conditionGain` is ignored. Work-order completion for `construct_infrastructure` does not auto-apply condition (`crop-operations.ts#applyFieldOperationCompletion` only handles `construct_structure`), so the agent claims the gain by calling `repair_infrastructure_asset` with the completed work order id.
- **Persisted state and invariants:** `lastConstructWorkOrderId`/`lastConstructMachineId` on the asset; invariant hub validates stamps.
- **Observation/alert:** `INFRASTRUCTURE_CONSTRUCTED` notice (lines 1133–1145) reports restored condition; status tool reports `enablingTool:'repair_infrastructure_asset'`.
- **Ledger/NAV settlement:** cash path posts repair cost once; construct path posts `costCents: 0` (the job's own labour/machine cost is the price). NAV is restored through the single pricer (Stage 9).
- **Exact source symbols:** `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `CONSTRUCT_CONDITION_GAIN_PCT`, `applyStructureConstruction`, `clearLinkedStorageFailure`, `createOperationWorkOrder`.
- **Evidence class:** source-verified.

## Entity-specific checks

- `conditionPct:100`, `failed:false` on cash repair — confirmed.
- `clearLinkedStorageFailure` (lines 975–1000) restores a linked storage asset to 100/`failed:false` without a second repair charge; driven by `repair_structure` of a linked bin/silo/cooler (not the pump path).
- A failed construct job grants no free condition: binding must be complete and bound to the asset; a duplicate work order id or already-full asset returns `PRECONDITION_FAILED`.
- `applyStructureConstruction` (lines 1540–1661) is the structure-side idempotent restoration; it clears failed assets whose id matches/includes the structure id.

## Findings

- No stage-specific finding. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](../README.md).
