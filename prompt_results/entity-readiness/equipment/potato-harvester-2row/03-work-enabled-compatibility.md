# 3. Work enabled, crop scope and compatibility

## Scope

The 150 hp tractor pairing, `[potato]` crop scope at activation, attach/travel overhead, operator qualification, crew-hours binding, 2 ac/h capacity, and double-booking guards (committed, leased-out, grounded, laid-up).

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| `[potato]` scope on the catalog row | `equipment.json` 864 (`crop_scope: ["potato"]`) | source-verified | Pass |
| `headerCoversCrop` semantics | `src/farmbench/engine/machinery.ts#headerCoversCrop` (1029) | source-verified | Pass — empty scope is general; non-empty must include crop |
| Harvest implement must cover the crop | `src/farmbench/engine/scheduler/machine-capability.ts#harvestImplementCoversCrop` (112), `machineCapabilityVerdict` (134) crop-scope block `CROP_SCOPE_MISMATCH` | source-verified | Pass — wrong-crop harvest refused with `CROP_SCOPE_MISMATCH` and `enablingTool: configure_machine` |
| Order-time wrong-crop refusal | `createHarvestWorkOrder` (`src/farmbench/tools/registry-work-order-harvest.ts`, scope check ~366) | source-verified | Pass — `IMPLEMENT_INCOMPATIBLE` before a work order exists (test PH2-001 committed) |
| Activation-time scope gate | `src/farmbench/tools/registry-work-order-activation.ts` ~1470–1490 (`harvestImplementCoversCrop`) | source-verified | Pass |
| 150 hp tractor requirement | `checkMachineConfigure` (`machinery.ts` 894) compares `powerHp` to `required_power_hp` (150); `machineCapabilityVerdict` attachment power block (830) | source-verified | Pass — 150 hp row-crop tractor is exactly compatible; a weaker tractor is refused `IMPLEMENT_INCOMPATIBLE` |
| Attach / travel cost | `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8` (`machinery.ts` 823/828), `FALLBACK_TRAVEL_SPEED_KMH = 8` (845); `checkMachineConfigure.switchHours/switchKm` | source-verified | Pass — 0.5 h and 4 km for a 0.5 h switch at 8 kph, billed as `switchHoursPending` |
| Operator qualification | `operatorQualifiedForOperation` (`scheduler/index.ts` 275) with `SPECIALTY_FOR_OPERATION.harvest = 'machine_operator'` (249) | source-verified | Pass — owner passes; a hired hand needs `machine_operator` specialty and the min skill floor |
| Crew-hours binding / queue | `runScheduler` crew slots; `activateOperationWorkOrder` `phase_capacity`/queue handling | source-verified | Pass — a saturated budget queues or projects `QUEUED` with an enabling tool |
| 2 ac/h capacity from 1.8 m × speed × work-rate | Catalog `acres_per_hour: 2` overrides `areaRateAcH` in `registry-work-orders.ts` (711–720); `machineWorkRateFactor` multiplies productive hours in `scheduler/index.ts` (1126) | source-verified | Pass — the published 2 ac/h is the order's `areaRateAcH`; condition scales it |
| Double-booking refused | `MACHINE_BUSY` (`registry-work-order-activation.ts` 1130–1150); `boundMachineIds` (`scheduler/work-orders.ts` 1834) | source-verified | Pass for active/queued orders; truck-specific double-booking via `truckDoubleBookingRefusal` |
| Leased-out / grounded / laid-up exclusion | `machineCapabilityVerdict` 176–212 (`MACHINE_LAID_UP`, `MACHINE_OUT_OF_SERVICE`); lease expiry; `machineGrounded` (`machinery.ts` 767) | source-verified | Pass |
| Custom-hire covers the potato lift | `hire_contractor` service list | source-verified | No dedicated potato-lift service; `combine_harvest` can still resolve the lifter header row by its scoped-header fallback (HARV-01) |

## End-to-end trace

- **Public tool/action**: `create_harvest_work_order` / `harvest_field` (handler `createHarvestWorkOrder`), `configure_machine`, `activate_work_order`.
- **Schema**: harvest tools take `fieldId`, optional `machineId`, `headerId`, `acres`, `frostOverride`, `trafficOverride`; `configure_machine` takes `machineId`, `attachmentId`, `headerId`, `cropId`.
- **Registration/availability**: `configureMachineToolEntry` (`machinery-configure.ts` 145) and the work-order tools are provider-visible; machinery phase `M/A/E`.
- **Handler → engine**: `createHarvestWorkOrder` validates maturity, trafficability, window, crop scope, then `createOperationWorkOrder` records `areaRateAcH` from the catalog and `switchHoursPending` from the configure.
- **Scheduler/Night caller**: `runScheduler` (through `createSchedulerSystem`) dispatches using `machineCapabilityVerdict`, `operatorQualifiedForOperation`, capacity slots, and `machineWorkRateFactor`.
- **Persisted state**: `state.workOrders[]` (`areaRateAcH`, `machineId`, `configuredAttachmentId`, `effectData`, `switchHoursPending`, `progressPct`); `machine.attachmentId`/`configure` (switch stamps).
- **Observation/alert**: `get_field_status`, `get_action_capacity` (`capacityTruthView`), `buildObservation` publish the queue, blocked reasons and enabling tools.
- **Ledger/NAV**: no ledger posting on booking; fuel/wear are posted on progress (scheduler `postWorkOrderCosts`).
- **Invariants**: `assertStateInvariants` and coverage/zone invariants (`assertCoverageInvariants`).

## Verdict

**Fully functional** for work order creation, crop-scope gating and compatibility, with one caveat: the only custom-hire path for a potato lift is the grain-named `combine_harvest` service (HARV-01).
