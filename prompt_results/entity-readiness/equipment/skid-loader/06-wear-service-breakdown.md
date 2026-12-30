# Stage 6 — Wear, service and breakdown

**Verdict for this stage: fully functional (source-verified), with one
documentation drift in the breakdown downtime rule (F-04).**

## Requirement

100 engine-hours or 500 km service trigger; `machineMaintenanceCostCents` charges
the condition-gain repair quote floored at restored NAV;
`breakdownHazard = min(.25, .01 + .15 × ((100 − condition)/100) × min(1, hours/10))`
capped at .6 under neglect or cold; a mid-construction breakdown sets
`outOfService` with readiness (prompt says 2 days, 5 if condition <20) and pauses
bound work orders; `schedule_maintenance` is the recovery action.

## Evidence matrix

| Gate | Status | Evidence class | Source symbol | Note |
|---|---|---|---|---|
| 100-hour service clock | pass | source-verified | `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `#MACHINE_SERVICE_INTERVAL_HOURS` (100) | counts from `lastServiceEngineHours` |
| 500 km clock | pass | source-verified | `#machineServiceOverdue`, `#MACHINE_SERVICE_DISTANCE_KM` (500), `#accumulateMachineOdometerKm` | `applyMachineOdometer` runs every tick, all rulesets |
| Service due gates work | pass | source-verified | `machineCapabilityVerdict` → `DUE_SERVICE` | `schedule_maintenance` also refuses before due |
| Maintenance cost | pass | source-verified | `#machineMaintenanceCostCents` | dealer repair quote for the full condition gain, floored at NAV write |
| Night service | pass | source-verified | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | runs at Night; resets condition to 100, `lastServiceEngineHours`, `odometerKm` 0; defers with notice when cash short |
| Breakdown hazard formula | pass | source-verified | `#breakdownHazard` | exact formula, standalone cap 0.25 |
| Neglect/cold cap 0.6 | pass | source-verified | `#machineBreakdownProbability` | neglect uplift + cold-risk, each clamp at 0.6 |
| Breakdown state | pass | source-verified | `machinery-system.ts` breakdown branch | sets `outOfService: true`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, planted spill |
| Break pauses work | pass | source-verified | `machinery-system.ts` (`brokenUnit` → `pauseWorkOrder`) | pauses `active`/`reserved` orders bound to the broken unit |
| Recovery path | pass | source-verified | `machinery.ts#machineRepairQuote`, `machineRepairQuote({conditionGain: 20...})`, `registry/machinery.ts#schedule_maintenance`, `registry/machinery-repair.ts#repair_machine` | `schedule_maintenance` shown on `DUE_SERVICE`; `repair_machine` for grounded/outOfService |
| Downtime rule | drift | source-verified | `#repairDowntimeDays` | base = `conditionGain <= 20 ? 2 : 4`, plus parts delay 0/5/2, minus express (−1) and yard (−1), floored 1; NOT keyed on current condition |

## End-to-end trace

- **Night pass**: `src/farmbench/engine/machinery-system.ts#createMachinerySystem`
  runs the fleet pass each phase. Machines that worked this tick accrue wear
  via `applyMachineWear` and roll breakdown via `rollBreakdown` with
  `machineBreakdownProbability`.
- **Breakdown**: a fire/break sets `outOfService`, `readyTick` at
  `readyTickAfterDays(clock.ticks, repairQuote.days)`, and records parts status.
  The work-order loop pauses any live order bound to the broken unit. Matching
  persisted paused orders are captured into `repairResumeWorkOrderIds` and
  resumed by the completion pass (`pausedWorkOrderIdsForMachine`).
- **Service**: `runScheduledMaintenance` runs at Night for machines with
  `maintenanceScheduled` or overdue service. It posts one `repairs`/`cash`
  entry, resets condition/service stamps and emits `MAINTENANCE_COMPLETED`;
  insufficient cash emits `MAINTENANCE_DEFERRED`.
- **Observation**: `SERVICE_DUE`, `MACHINE_GROUNDED`, notices; status exposes
  `hoursUntilService`, `dueInKm`, `outOfService`, `readyTick`, `partsStatus`,
  `repairTimeDays`.
- **Invariants**: `assertStateInvariants` checks ids, conditions and money.

## Documentation drift (F-04)

The prompt (and prior notes) state "readiness in 2 days (5 if condition <20)".
The code keys downtime on the repair's `conditionGain`, not the machine's
current condition: a 20-point gain gives a 2-day base; any larger gain gives 4
days, before parts delay. With parts on hand a breakdown on a 20-condition
loader mid-construction resolves in 2 days; with ordered parts it resolves in
4 days (or 7 in the peak window). This is a documentation mismatch, not a
functional break.

