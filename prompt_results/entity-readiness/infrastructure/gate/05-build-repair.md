# Stage 5: Build, repair and condition restoration

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

Persona: seed `gate-audit-140`, ruleset `standard`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_infrastructure_asset` (59.93) and the `construct` operation of `start_work_order` are registered |
| Reachable | PASS | repair requires an existing id, cash or a completed bound construct work order |
| Executed | PARTIAL | direct cash repair is live; a completed `construct_infrastructure` order does **not** auto-apply its condition gain |
| Effective | PARTIAL | `applyInfrastructureConstruction` restores +10 and can clear `failed`; the only caller is a second tool call |
| Observable and recoverable | PARTIAL | repair description mentions the work-order route; no notice/status hint discloses it |
| Settled and durable | PASS | repair posts one ledger pair, is idempotent at condition 100, and clears notice stamps |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Direct repair tool.** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` → `repair_infrastructure_asset` (59.93, `M/A/E`, action `repair_infrastructure`). Handler: unknown id → `UNKNOWN_ID`; no work order → `NO_REPAIR_NEEDED` if not failed and condition 100; `INSUFFICIENT_CASH` if `cashCents < repairCostCents`; otherwise `repairInfrastructureAsset(state, assetId, state.clock)`.
- **Repair engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` (1003–1060): sets `conditionPct: 100`, `failed: false`, stamps `lastInspectedYearIndex`/`lastInspectedDay`, optional `lastConstructWorkOrderId`/`lastConstructMachineId`, clears both notice stamps via `withoutNoticeStamps`, posts `repairs` debit / `cash` credit of `repairCostCents` (15,000c for a gate), and refreshes field derates. Guard at line 1014 makes a second repair with nothing to fix a no-op (no second charge).
- **Construct work order.** `src/farmbench/tools/registry/scheduler.ts#start_work_order` (order 10) calls `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; with `operation: 'construct'` and `assetId`, it validates the asset exists and stores `effectData = { kind: 'construct_infrastructure', assetId, conditionGain: CONSTRUCT_CONDITION_GAIN_PCT }` (10). Caller `conditionGain` is ignored and echoed. Binding is re-validated by `repair_infrastructure_asset` (`kind === 'construct_infrastructure' && effectData.assetId === assetId` and `order.status === 'complete'`).
- **Construction application.** `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` (1066–1152): idempotent on `lastConstructWorkOrderId`, `conditionPct = min(100, existing + 10)`, clears `failed` when the new condition exceeds `STRUCTURE_FAILED_CONDITION_PCT` (20), emits `INFRASTRUCTURE_CONSTRUCTED`, posts no cash. Its **only** caller is the `workOrderId` branch of `repair_infrastructure_asset`. `applyStructureConstruction` (1540) is the structure-only twin, called from `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` for `construct_structure`, not for `construct_infrastructure`.
- **Completion gap.** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` line 1605 returns `state` unchanged for `operation === 'construct'` unless `effectData.kind === 'construct_structure'`. A completed `construct_infrastructure` work order therefore does not itself restore gate condition (finding GT-01). A *failed* job cannot grant condition: the repair tool requires `status === 'complete'`.
- **Linked storage.** `src/farmbench/engine/infrastructure-assets.ts#clearLinkedStorageFailure` restores a linked bin/silo condition and clears its failure after `repair_structure` already paid; out of gate scope (no gate struct link).
- **Invariants / observation.** Repair clears notice stamps so a later failure notifies again; `assertInfrastructureState` validates failure/inspection dates; `get_infrastructure_status` shows condition 100 and `enablingTool: null` after repair.

## Entity-specific checks

- `repairInfrastructureAsset` sets condition 100 and `failed: false` — source-verified.
- `CONSTRUCT_CONDITION_GAIN_PCT = 10` and `applyStructureConstruction` is idempotent on `lastConstructWorkOrderId` — source-verified (structure path).
- The gate's construct path is real but requires a second `repair_infrastructure_asset` call with `work_order_id`; no automatic completion effect — source-verified (GT-01).
- A failed job grants no condition for free: `PRECONDITION_FAILED` without a completed bound order — source-verified.

## Findings

- GT-01 (Medium) — completed `construct_infrastructure` work orders do not auto-apply condition and the second-step call is undisclosed. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
