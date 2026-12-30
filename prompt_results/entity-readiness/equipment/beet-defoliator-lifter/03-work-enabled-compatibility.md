# 3. Work enabled, crop scope and compatibility

## Scope

`checkMachineConfigure` and `headerCoversCrop` enforcing `[sugar_beet]` at activation; a compatible 200 hp tractor, 0.5 h attach and 8 kph travel accruing to the order; operator qualification and crew-hours; the 2.5 ac/h rate from 3 m width, speed and `machineWorkRateFactor`; double-booking guards.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| `configure_machine` validates capability, power and scope | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` 148 → `checkMachineConfigure` (`engine/machinery.ts` 894) | source-verified | Pass — `IMPLEMENT_INCOMPATIBLE` on mismatch (unknown implement, self-attachment, capability mismatch, power shortfall) |
| `headerCoversCrop` treats `['sugar_beet']` as covering only sugar beet | `engine/machinery.ts#headerCoversCrop` 1029 | source-verified | Pass — empty scope is general-purpose; a non-empty scope must include the crop |
| Bound implement scope enforced at activation and dispatch | `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts` 134) — `scopeEntry = attachment ?? boundEquip`; `CROP_SCOPE_MISMATCH` | source-verified | Pass — the sugar-beet lifter's `crop_scope` refuses potato, corn, wheat, etc. at both `activate_work_order` and scheduler dispatch |
| Bare tractor cannot lift a root crop | `machineCapabilityVerdict` root-crop branch (`harvestImplementCoversCrop`) | source-verified | Pass — `IMPLEMENT_INCOMPATIBLE` "root-crop harvest requires an owned scoped lifter or an explicitly bound header", `enablingTool: buy_machine` |
| A scoped lifter owned elsewhere cannot legalize an incompatible bound unit | same | source-verified | Pass — `boundScopedImplement` reads only the bound machine, its configured attachment or its header |
| Order-time bound-machine scope checked before queueing | `src/farmbench/tools/registry-work-order-harvest.ts` 360–410 | source-verified | Pass — a wrong-crop `machineId` on `harvest_field` returns `IMPLEMENT_INCOMPATIBLE` rather than queueing |
| 200 hp requirement enforced | `machineCapabilityVerdict` power check (`attachment.required_power_hp` vs `boundEquip.power_hp` or `boundEquip.required_power_hp`) | source-verified | Pass — a 150 hp tractor is refused; a 300 hp tractor satisfies 200 hp |
| 0.5 h attach + 8 kph travel accrue to the bound order | `ATTACH_SWITCH_HOURS = 0.5` (`engine/machinery.ts` 823), `SWITCH_TRAVEL_KMH = 8` (828), `checkMachineConfigure` returns `switchHours`/`switchKm`; both `configureMachineToolEntry` (768–790) and `registry-work-order-activation.ts` (1229–1241) add them to `order.switchHoursPending` | source-verified | Pass — 0.5 h and 4.0 km per attach change; the scheduler debits `switchHoursPending` before productive work (`engine/scheduler/index.ts` 1107) |
| Order binds or queues with an actionable path | `activate_work_order` / scheduler auto-dispatch; operator and crew slots | source-verified | Pass — unavailable operator or crew slot leaves the order queued with the refusal code; `machineCapabilityVerdict` blocks until the enabling tool runs |
| Operator qualification | `operatorQualifiedTiers` + `equipment_training` certification; `machineCapabilityVerdict` | source-verified | Pass — T3 requires a certified operator (or `operatorQualifiedTiers` including T3); the cert path is live via `manage_workforce` |
| `machineWorkRateFactor` scales pace | `engine/machinery.ts#machineWorkRateFactor` 362 | source-verified | Pass — 1 at condition ≥ 70, linear 0.8–1.0 for 40–69 (58 → 0.86), 0 below `GROUNDED_CONDITION` (40) |
| 2.5 ac/h rate | `registry-work-orders.ts` 700–718 (`catalogAcresPerHour` → `areaRateAcH`); scheduler `capacity.ts` 1019 | source-verified | Pass — the implement row's `acres_per_hour: 2.5` overrides the width/speed plan; the tractor supplies power only |
| Partial field stops at a stored boundary | scheduler acres/hour × hours; `order.acres` boundary | source-verified | Pass — the scheduler consumes `hours × areaRateAcH` and stops at `order.acres`; remainder stays on the order |
| Double-booking guards | `machineCapabilityVerdict`: `MACHINE_LAID_UP` (with `enablingTool: unlay_machine`), lease expiry, `MACHINE_OUT_OF_SERVICE` for grounded, `DUE_SERVICE`, `MACHINE_NOT_DELIVERED`, plus `boundMachineIds(state.workOrders)` slot accounting | source-verified | Pass — one live machine/order slot per machine; laid-up, leased-out, grounded and overdue sets refuse binding |

## End-to-end trace

- **Public tool/action**: `configure_machine` (`action: 'configure'`), `harvest_field` (`src/farmbench/tools/registry/field-work.ts` 655), `activate_work_order`, `resume_work_order`, `get_action_capacity`.
- **Schema**: `configure_machine` requires `machineId` and admits `attachmentId`, `cropId`, `operation`, `options`; `harvest_field` requires `fieldId` and admits `machineId`, `headerId`, `cropId`, frost override.
- **Handler**: `configureMachineToolEntry` (148); `harvest_field` → work-order creation (`registry-work-order-harvest.ts`).
- **Engine mutation**: `checkMachineConfigure` stamps `attachmentId`/`configured` on the machine and returns switch hours; `createWorkOrder` stores `operation: 'harvest'`, `cropId`, `machineId`, `areaRateAcH`.
- **Scheduler/Night**: `machineCapabilityVerdict` on every tick; switch-hours debit; `hours × areaRateAcH` progress; pause reasons for weather/operator.
- **Persisted state**: `state.machinery.machines[].attachmentId`, `state.workOrders[]` (`status`, `pausedReason`, `machineId`, `operatorId`, `switchHoursPending`, `areaRateAcH`, `acres`).
- **Observation/alert**: `get_machinery_status`, `get_action_capacity`, `get_work_order_status`, `buildObservation` (stage 04).
- **Ledger/NAV**: no direct posting here; the work order drives fuel/wear in later stages.
- **Invariants**: `assertStateInvariants` after invoke and at tick close.
- **Exact source symbols**: `checkMachineConfigure`, `headerCoversCrop`, `machineCapabilityVerdict`, `machineWorkRateFactor`, `ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH`, `configureMachineToolEntry`.

## Verdict

**Fully functional** for work enablement and compatibility. The one caveat is that the sugar-beet `harvest_field` tool does not accept a `configuredAttachmentId` (the bundle is resolved from the tractor's `configure_machine` attachment), so the correct call sequence is `configure_machine(tractor, beet lifter)` → `harvest_field(machineId: tractor)`; a missing configure is refused with the right `enablingTool`.
