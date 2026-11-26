# Stage 4 — Construction work enabled (`skid_loader_blade`)

**Stage verdict:** Partially functional. A completed `construct` work order really changes structure condition/resale and is consumed by `repair_structure`; the gain is caller-controlled (SLBLADE-002) and the job is not entity-exclusive (SLBLADE-003). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `construct_structure` effect requires a structure | `tools/registry-work-orders.ts#createOperationWorkOrder:237-268` | source-verified | Reachable | Pass |
| Default condition gain 10% | `engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT:46`; `engine/crop-operations.ts:1211-1219` | source-verified | Effective | Pass for default |
| Gain idempotent on `lastConstructWorkOrderId` | `engine/infrastructure-assets.ts#applyStructureConstruction:840-852`, `:863-881` | source-verified | Settled | Pass |
| Resale uplift from stable full-condition basis | `applyStructureConstruction:853-862`; `engine/machinery.ts#assetFullConditionValueCents:386-392` | source-verified | Effective | Pass |
| Scheduler actually completes construct orders | `engine/scheduler/index.ts:2141-2152` calls `applyFieldOperationCompletion` | source-verified | Executed | Pass |
| `repair_structure` consumes the construct stamp | `tools/registry/machinery-repair.ts:441-471` | source-verified | Effective | Pass |
| Non-construction job refused | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:502-537`, `:738-766` | source-verified | Effective | Pass |
| Caller-controlled gain | `tools/registry-work-orders.ts:253-260` | source-verified | Effective | Fail — SLBLADE-002 |

## Full trace

- **Public tool / schema:** `start_work_order` / `activate_work_order` (`tools/registry/scheduler.ts`; schemas in `input-schema-fallbacks.json` admit `structureId`, `machineId`, `attachmentId`, `conditionGain`).
- **Availability:** `construct` mapped to `machine_operator` resources (`engine/scheduler/index.ts:252`); `isYardOnlyMachine` (`scheduler/capacity.ts:148-160`) keeps this construct-only row out of generic field slots.
- **Handler / engine mutation:** `createOperationWorkOrder` stores `construct_structure`; activation and each Night re-validate with `machineCapabilityVerdict`; completion calls `applyStructureConstruction` which stamps `lastConstructMachineId`, `lastConstructWorkOrderId`, `constructReady` and emits `STRUCTURE_CONSTRUCTED`.
- **Scheduler/Night caller:** `applyFieldOperationCompletion` at scheduler completion; `advanceInfrastructureNight` (`infrastructure-assets.ts:1201-1285`) emits failure/inspection notices.
- **State / invariants:** `state.structures` condition/resale/basis; `state.workOrders`; invariant hub checks work-order machine/operator binding (`state/invariants.ts:670-673`).
- **Observation:** `get_machinery_status` shows `attachmentId`; `buildObservation` surfaces work orders and enabling tools; `repair_structure` names `start_work_order`/`activate_work_order` on missing precondition.
- **Ledger / NAV:** structure resale recomputed once from `fullResaleValueCents`; `scoring.ts#environmentalQualityBreakdown` prices structure condition; no double count.
- **Repeatability:** `lastConstructWorkOrderId` makes a replay a no-op; a new work order id is required for a second gain.

## Finding references

- SLBLADE-002 (High), SLBLADE-003 (Medium).
