# Stage 4 — Construction work enabled

**Stage verdict: Partially functional.** Evidence class: **source-verified**. No runtime probe. A `construct` work order bound to `skid_loader_forks` genuinely changes structure condition and resale through the Night/scheduler completion path and is idempotent, but the gain is a flat published 10 points rather than priced by work performed (FRK-CONSTRUCT-GAIN, Critical), and the sub-task suitability gate is not wired into the order (FRK-SUBTASK-GATE, High).

Public tool/action: `start_work_order` (`src/farmbench/tools/registry/scheduler.ts`, order 10, `M/A/E`, with `requiredAttachmentId`/`attachmentKind` in its hand-written `inputSchema` via `schemaWithExtraArgs`), `activate_work_order` (order 12), and lifecycle verbs in `schedulerToolEntries`. `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, line 822) is the shared builder; for `operation === 'construct'` it requires `structureId` or `assetId` (line 896–906) and builds `effectData` with `kind: 'construct_structure'`, `structureId`, `conditionGain: CONSTRUCT_CONDITION_GAIN_PCT` (10) plus optional `requiredAttachmentId`/`attachmentKind` (line 870–895). Caller `conditionGain` is ignored and echoed as `ignoredConditionGain` (line 845–848). For `assetId` it builds `construct_infrastructure` with the same flat gain (line 864–868).

Capability gate: `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, line 112) requires fleet `construct` capability (line 360–370), then checks attachment selectors (line 385–424) and, only when `effectData.subTask` exists, the loader suitability/overload/operator gate (line 435–519). A construct order bound directly to `skid_loader_forks` sees `boundEquip.kind === 'loader'` → `isLoader = true`, but the suitability block is skipped because no tool writes `subTask` (finding FRK-SUBTASK-GATE).

Execution and completion: the scheduler calls `applyFieldOperationCompletion` for completed orders (`src/farmbench/engine/scheduler/index.ts:2616`); `construct` is not in `ZONE_COMMITTABLE_OPS` (`zone-commit.ts:16–23`), so the completion hook always runs. `applyFieldOperationCompletion` (`crop-operations.ts:1596–1614`) routes `operation === 'construct'` → `applyStructureConstruction(state, { structureId, conditionGain: effectData.conditionGain ?? CONSTRUCT_CONDITION_GAIN_PCT, machineId: order.lastMachineId ?? order.machineId, workOrderId: order.id, clock })`. `applyStructureConstruction` (`src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, line 1540–1608) refuses when `conditionGain <= 0`, structure already 100, or `structure.lastConstructWorkOrderId === input.workOrderId` (line 1568–1579) — idempotent on the work-order id. It raises `condition` by the flat gain, recomputes `resaleValueCents` from `fullResaleValueCents`, stamps `fullResaleValueCents`, `lastConstructMachineId`, `constructYearIndex`, `constructDay`, `constructReady`, clears storm damage at 100, and clears a failed asset whose id matches (line 1580–1608). The asset variant `applyInfrastructureConstruction` (line 1066–1152) does the same flat +10 on `conditionPct` with `lastConstructWorkOrderId` idempotency.

Intended effect is real condition/resale, not a notice: `CONSTRUCT_CONDITION_GAIN_PCT = 10` (`infrastructure-assets.ts:111`) and the completion path is live. But nothing scales the gain with hours, load, attachment or work performed — the same 10 points come from a minimal order and a long, loaded one (FRK-CONSTRUCT-GAIN). There is no revenue posting in construct completion; the only economic effect is a structure NAV uplift that a later `sell_structure` can realize net of commission/transport. `lat.md/machinery-labor.md` explicitly says "a missing construct gain defaults to the published CONSTRUCT_CONDITION_GAIN_PCT."

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `start_work_order`/`activate_work_order` single registrations; construct builder shared; selector args in schema |
| Reachable | PASS | fleet `construct` capability from forks; structure/asset id validated; bound owned machine/operator |
| Executed | PASS | scheduler → `applyFieldOperationCompletion` → `applyStructureConstruction`, live mutation, idempotent once-key |
| Effective | PARTIAL | condition +10 and resale recompute are real; gain is flat, not priced; sub-task suitability gate dead |
| Observable and recoverable | PASS | `UNKNOWN_STRUCTURE`, `UNKNOWN_ASSET`, `VALIDATION_ERROR` (no target), `IMPLEMENT_INCOMPATIBLE` + `configure_machine`/`buy_machine`, `WRONG_ATTACHMENT` at configure |
| Settled and durable | PASS | `lastConstructWorkOrderId` persisted; resale/full-basis stamped; NAV consumes resale; invariants at effect/tick boundaries |
| Repeatable and economical | NOT VERIFIED | replay adds nothing (idempotency proven statically); no fixed-seed 365-day run; economics not established |

## Trace

`TOOL_REGISTRY` → `start_work_order` invoke → `createOperationWorkOrder(state,'construct',args)` → `WorkOrderState.effectData = {kind:'construct_structure', structureId, conditionGain:10, requiredAttachmentId?, attachmentKind?}` → `activate_work_order` → `machineCapabilityVerdict` (selector/sub-task gates) → scheduler phase advance → `applyFieldOperationCompletion` → `applyStructureConstruction` → `state.structures[i]` condition/resale + `lastConstructWorkOrderId` → Night/phase tick invariants → `computeNav` structure bucket. Evidence class: **source-verified**.

Back to the [pack index](README.md).
