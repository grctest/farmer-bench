# Stage 7 — Wear, service and breakdown

**Stage verdict: Fully functional.** **Evidence class: source-verified.** No runtime probe was performed.

**Run frame:** seed `'MW-AUDIT-7'`, `standard`, default opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| Wear formula `min(5, hours×wearFactor×0.1×weatherWearMultiplier)` | Pass | `applyMachineWear` line 275–279: `baseWear = hours * input.wearFactor * 0.1`, `wearPoints = Math.min(5, baseWear * weatherMultiplier * (1 + overloadUplift))` | source-verified |
| Hours and condition persisted | Pass | `withRecomputedResale(machine, condition)` + `engineHours` write (`machinery.ts` lines 280–294); odometer advances every phase (`machinery-system.ts#applyMachineOdometer` line 671, unconditional) — F-EQ-02 resolved | source-verified |
| Service at 100 h or 500 km; truthful countdown | Pass | `MACHINE_SERVICE_INTERVAL_HOURS = 100` (line 237), `MACHINE_SERVICE_DISTANCE_KM = 500` (line 657), `machineHoursUntilService` (line 240), `machineServiceOverdue` (line 747) checks both | source-verified |
| `runScheduledMaintenance` debits floored quote | Pass | `machineMaintenanceCostCents = max(dealerRepairQuote, NAV uplift)` (`machinery.ts` line 253); Night pass posts `repairs`/`cash` and resets service clock/odometer (`machinery-system.ts#runScheduledMaintenance` lines 2680–2802); insufficient cash defers without partial posting | source-verified |
| Breakdown hazard formula / cap 0.6 on live tick | Pass | `breakdownHazard = min(0.25, 0.01 + 0.15×((100−condition)/100)×min(1,hours/10))` (`machinery.ts#breakdownHazard` line 301); `machineBreakdownProbability` caps total at 0.6 (`#machineBreakdownProbability` line 317); live roll `rollBreakdown` in machinery tick (`machinery-system.ts` lines 423–476) | source-verified |
| Disclosed alert | Pass | SERVICE_DUE / MAINTENANCE_DEFERRED / MAINTENANCE_COMPLETED notices; `paused_operator` breakdown alert names `repair_machine` + `activate_work_order` (`observe.ts#buildObservation`) | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `schedule_maintenance` (`machineryToolEntries`, order 47, phase `E`) books the service; `get_machine_status` publishes `machineHoursUntilService`, condition, service flags; `repair_machine` handles breakdowns.
- **Registration/availability predicate.** One entry each; `availableToolsForState` phase gating; `schedule_maintenance` available in evening.
- **Handler.** `schedule_maintenance.invoke` sets `maintenanceScheduled`; `runScheduledMaintenance` is the Night authority that actually posts and restores condition.
- **Engine mutation.** `applyMachineWear` → condition/hours/mudWorkHours; `rollBreakdown` → `outOfService`/`readyTick`; `completeReadyRepairs` resumes work orders via `pausedWorkOrderIdsForMachine` (`machinery.ts#pausedWorkOrderIdsForMachine` line 1178; `machinery-system.ts#completeReadyRepairs` line 1049).
- **Scheduler/Night caller.** `createMachinerySystem` wear/breakdown pass every tick; Night `runScheduledMaintenance` (line 673) and odometer (line 671).
- **Persisted state & invariants.** `machine.condition`, `engineHours`, `odometerKm`, `lastServiceEngineHours`, `outOfService`, `readyTick`, `mudWorkHours`. `assertStateInvariants` bounds condition 0..100 and safe-integer hours.
- **Observation/alert.** SERVICE_DUE at due-moment (not only after Night debit); `get_machine_status` condition rows via `machineryConditionRepairProjection` (`machinery-system.ts#machineryConditionRepairProjection` line 2824) with `grounded` flag.
- **Ledger/NAV settlement.** `repairs`/`cash` once per service, floored at NAV uplift to prevent minting; `withRecomputedResale` keeps NAV consistent with condition.
- **Exact source symbols.** `machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#machineHoursUntilService`, `#machineMaintenanceCostCents`, `#breakdownHazard`, `#machineBreakdownProbability`, `#rollBreakdown`, `#repairMachine`, `#MACHINE_SERVICE_DISTANCE_KM`; `machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#applyMachineOdometer`, `#completeReadyRepairs`.

## Findings for this stage

None. The "invariants only at effect/tick boundaries" claim is resolved: `assertStateInvariants` runs on post-invoke state from `runner/dispatcher.ts#invokeToolCore` line 1620.

Back to [index](README.md).
