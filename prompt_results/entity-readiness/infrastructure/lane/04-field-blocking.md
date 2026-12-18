# Stage 4: Field blocking and work gating

**Stage verdict: Fully functional (source-verified).** A failed lane with a matching field id or no field scope blocks field work through the scheduler's specific, named gate, and the block clears on repair. No runtime probe was performed.

## Persona / frame

Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. A failed lane must stop an existing field operation and tell the agent exactly which asset to repair.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `infrastructureBlocksField` (`infrastructure-assets.ts:1247`), `infrastructureFieldGate` (`infrastructure-service.ts:302`), `failedInfrastructureKinds` (1234), `failedInfrastructureCount` (1156) all exported. |
| Reachable | PASS | Reached by the scheduler at dispatch (`scheduler/index.ts:964–995`, 1250, 1812, 1890) and by the irrigation-order gate (`field-work-irrigation-gates.ts:40`). |
| Executed | PASS | Failed access asset with matching/unscoped field pauses the work order and emits the specific gate code. |
| Effective | PASS | Work cannot proceed; the rejection names failed asset ids, kinds, scope and `repair_infrastructure_asset`. |
| Observable and recoverable | PASS | Code `FIELD_BLOCKED_BY_LANE` with `enablingTool`; asset watch maps the pause reason to `repair_infrastructure_asset` (`observe-views.ts:2489`). |
| Settled and durable | PASS | Paused order persists as resource-holding with `pausedReason`; repair clears `failed`, so subsequent passes run. |
| Repeatable and economical | Not re-probed | No fixed-seed dispatcher run executed. |

## Complete trace

- **Public tool / action + schema.** No dedicated "block" tool; blocking is a dispatch-time gate. `activate_work_order` / scheduler verbs are the affected public tools; `get_infrastructure_status` supplies `blockingCode`/`failedAssetIds` details for a field-scoped asset (registry 453–466).
- **Registration / availability predicate.** Gate evaluation is unconditional inside the scheduler pass for every active field-bound order (`scheduler/index.ts:969–973`).
- **Handler / engine mutation.** `infrastructureBlocksField(state, fieldId)` (1247–1257) returns true when an asset is `failed === true`, its kind is in `DRAINAGE_ASSET_KINDS` (which includes `lane`, `infrastructure-service.ts:164–169`), and its `fieldId === fieldId || fieldId === undefined`. `failedInfrastructureKinds` (1234–1245) returns all failed kinds matching/unscoped to a field; `field-work-irrigation-gates.ts#assertIrrigationOrderGates` uses it for well/pump only (40–49). `infrastructureFieldGate` (302–327) returns `{blocked:true, code:'FIELD_BLOCKED_BY_LANE', data:{fieldId, failedAssetIds, failedKinds, scope, enablingTool:'repair_infrastructure_asset'}}`.
- **Scheduler / Night caller.** `scheduler/index.ts:964–995` computes the gate and pauses the order with `pauseWorkOrder(order,'weather',reason,...)`, where `reason` is `field blocked by lane asset(s) <id> (field|unscoped)` when the gate is blocked; the emitted code is `infraGate.code` and `enablingTool` is `repair_infrastructure_asset` (990–995). Additional checks at 1250, 1812, 1890 apply the same predicate.
- **Persisted state and invariants.** Paused work-order record with `pausedReason`; `isResourceHoldingStatus` / `isPaused` select it for the asset watch (`scheduler/work-orders.ts`); invariants validate work-order status transitions.
- **Observation / alert.** `observe-views.ts#projectAssetWatch` maps pause prefix `field blocked by ` to `affects:['field_access']` (2474) and recovery tool `repair_infrastructure_asset` (2489) and attaches the paused order ids to the lane row (2652–2657).
- **Ledger / NAV settlement.** A paused order consumes no further field hours/fuel; no cash post at block time. Repair posts the recorded repair cost (stage 5).
- **Exact source symbols.** `infrastructureBlocksField` (1247), `infrastructureFieldGate` (`infrastructure-service.ts:302`), `DRAINAGE_ASSET_KINDS` (`infrastructure-service.ts:164`), scheduler gate (964–995), `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts:30`).
- **Evidence class.** source-verified.

## Entity-specific checks

- Failed lane with matching `fieldId` OR no `fieldId` blocks field work — PASS (1251–1256).
- The rejection is specific: `FIELD_BLOCKED_BY_LANE`, failed ids/kinds and `repair_infrastructure_asset` — PASS (`infrastructure-service.ts:313–326`, scheduler 977–995).
- Clears on repair: `repairInfrastructureAsset` sets `failed:false` (1018), so `infrastructureBlocksField` returns false on the next pass — PASS.
- Scope note: `failedInfrastructureKinds` is consumed for well/pump in the irrigation-order gate; a failed lane is blocked by the scheduler's `infrastructureBlocksField`, which is the authoritative field-work gate. This is sufficient for the loop; the irrigation gate's narrower scope is not a lane defect.
- Housing (`housing.ts`) gates barn service via `structureProvidesService`/`barnCapacityLossHead`, not lane blocking — correctly out of lane scope.

## Resolved since prior audit

- Confirmed current: the failed-asset field block names ids/kinds with `repair_infrastructure_asset` in `scheduler/index.ts:977–995`.

## Findings

- No stage-specific finding; see the pack-wide findings in `findings-and-fixes.md`.

Back to the [pack index](README.md).
