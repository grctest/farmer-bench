# Stage 3 — Work enabled, crop scope and compatibility

**Stage verdict:** Partially functional (`BDL-001`, `BDL-004`, `BDL-006`, `BDL-009`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Power / capability gate: 200 hp requirement and `harvest` capability | `engine/machinery.ts#checkMachineConfigure:463-524`; `tools/registry-work-order-activation.ts#resolveMachineBinding:753-884` (`check` at `:852-869`); `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:107-140` | `source-verified` | Executed | Pass when the set is bound as a tractor attachment; power check uses the power unit's `power_hp` |
| Explicit header crop-scope check when `headerId` is supplied | `tools/registry-work-order-harvest.ts:110-140`; `engine/harvest.ts#headerMismatchAtOrder:309-324`; `tools/registry-work-order-activation.ts:803-850` | `source-verified` | Reachable | Pass only when the caller supplies a header |
| **Bound machine's own `crop_scope` is not checked for a harvest order** — fallback is a fleet-wide `some()` | `engine/scheduler/machine-capability.ts#harvestImplementCoversCrop:51-59`, `#machineCapabilityVerdict:142-217` (fallback `:202-217`); `tools/registry-work-order-activation.ts:561-570` | `source-verified` | Effective | **Fail — `BDL-001` (High)**: the beet set can bind a potato harvest when any catalog entry covers potato |
| Attach 0.5 h / travel 8 kph accrue to the order | `engine/machinery.ts#ATTACH_SWITCH_HOURS:431`, `#HEADER_SWITCH_HOURS:433`, `#SWITCH_TRAVEL_KMH:436`, `#checkMachineConfigure:514-523`; `tools/registry-work-order-activation.ts:876-879` | `source-verified` | Executed | Pass |
| Operator qualification, crew hours and queue path | `tools/registry-work-order-activation.ts:150-215,571-608`; `engine/scheduler/index.ts#operatorQualifiedForOperation`, `#availableOperatorIds:1167`; `engine/scheduler/capacity.ts:65-92` | `source-verified` | Executed | Pass — busy fleet/operator queues with `workOrderId`/`enablingTool` |
| 2.5 ac/h from 3 m / speed / `machineWorkRateFactor` | `engine/scheduler/index.ts:598-602` applies `machineWorkRateFactor(machine.condition)`; `areaRateAcH` comes from `tools/registry-work-orders.ts:316-320` (6 m, 6 kph, 0.8) → `engine/physics.ts:75-78`; `acres_per_hour` read only in `catalog/economics.ts:148-163` | `source-verified` | Effective | **Fail — `BDL-004` (High)** |
| Double-book / grounded / undelivered guard | `tools/registry-work-order-activation.ts:113-141,591-596`; `machine-capability.ts:74-104`; `engine/state/invariants.ts:842` | `source-verified` | Executed | Pass for active/reserved orders, condition <40 and pre-delivery |
| Laid-up set can still be bound | `laidUp` read only by observe/alerts/night protection; no gate in `machineCapabilityVerdict` or activation | `source-verified` | Reachable | **Fail — `BDL-006` (High, stage 9)** |
| Which machine owns the lift wear is order-dependent | `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:286-326` iterates sorted machine ids; `machine-capability.ts:122-140` lets any owned harvest-capable machine satisfy the tractor binding | `source-verified` | Effective | Partial — `BDL-009` (Medium) |

## Full end-to-end trace

- **Public tool / exact schema:** `harvest_field` (action `harvest`, phase M/A/E, generated schema with `fieldId`, `acres`, `machineId`, `operatorId`, `headerId`, `implementWidthM`, `speedKmh`, `frostOverride`, `trafficOverride`); `activate_work_order` (action `activate`, generated schema with `machineId`, `operatorId`, `attachmentId`, `headerId`, `id`); `configure_machine` (schema includes `attachmentId`, `headerId`, `cropId`, `operation`, `optionIds`).
- **Registration / availability predicate:** `fieldWorkToolEntries`, `schedulerToolEntries`, `configureMachineToolEntry` each registered once (`tools/registry.ts#TOOL_REGISTRY:380-429`); no machinery domain predicate in `availableToolsForState:498-517`.
- **Handler:** `createHarvestWorkOrder` → `maybeActivateCropWorkOrder` (`tools/registry-work-orders.ts:1453-1533`) → `activateOperationWorkOrder` (`registry-work-order-activation.ts:60+`) → `resolveMachineBinding:753-884` → `machineCapabilityVerdict:561-570`; scheduler re-runs the same verdict at `engine/scheduler/index.ts:703,994`.
- **Engine mutation:** order created and reserved/active or queued; machine/header stamps and `switchKm` persisted; `state.workOrders`/`state.machinery.machines` updated. Rejections leave state unchanged.
- **Scheduler / Night caller:** `runScheduler` revalidates capability (`engine/scheduler/index.ts:703,994`), pauses on unqualified operator or breakdown (`:525-585`), applies trafficability gate (`:549-565`); night machinery pass consumes `lastProgressHours`.
- **Persisted state + invariants:** `WorkOrderState` requires bound machine and operator (`invariants.ts:462-465`); unique bound machine (`:842`); catalog crop scope stored but not re-read at activation for the bound implement.
- **Observation / alert:** proposed/queued orders surface `activate_work_order` in `buildObservation` (`engine/observe-views.ts:2068-2099`); `get_field_status` reports crop and trafficability; `machine:cold_start`/`laid_up` alerts in `observe-alerts.ts:921-939`.
- **Ledger / NAV settlement:** no cash at binding; fuel/wear post when progress occurs (`engine/scheduler/index.ts#postWorkOrderCosts:1212-1235`).
- **Callers / rollback / duplicates / units:** rejection codes `IMPLEMENT_INCOMPATIBLE`, `MACHINE_NOT_DELIVERED`, `MACHINE_OUT_OF_SERVICE`, `NO_OPERATOR`, `OPERATOR_BUSY`, `MACHINE_BUSY`, `FIELD_NOT_TRAFFICABLE`, `FROST_RISK` are specific and non-destructive; no caller-supplied price; switch hours 0.5 and travel 8 kph are catalog constants. Source-only.

## Finding references

- `BDL-001` — fleet-wide crop-scope fallback (High).
- `BDL-004` — catalog 2.5 ac/h rate dead (High).
- `BDL-006` — laid-up set still hitchable (High, stage 9).
- `BDL-009` — auto-bind order-dependence (Medium).
