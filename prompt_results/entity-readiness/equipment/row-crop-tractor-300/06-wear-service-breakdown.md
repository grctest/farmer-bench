# Stage 6: Wear, service and breakdown

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `schedule_maintenance` (`machinery.ts#machineryToolEntries`, order 47) and `get_machinery_status` registered once. |
| Reachable | PASS | Service is triggered by crossed 100 h/500 km intervals or explicit booking; `MAINTENANCE_DEFERRED` when cash short names `borrow_operating_line`. |
| Executed | PASS | `createMachinerySystem` rolls breakdowns and runs `runScheduledMaintenance` at Night. |
| Effective | PASS | Condition/hours/odometer/readyTick/outOfService persist; bound orders pause. |
| Observable and recoverable | PASS | `SERVICE_DUE`, `MACHINE_BREAKDOWN`, `repair_machine` enabling tool; `hoursUntilService`/`dueInKm` in status. |
| Settled and durable | PASS | Service quote debited once at `machineMaintenanceCostCents`, floored at NAV gain. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Trace

- **Service intervals.** `MACHINE_SERVICE_INTERVAL_HOURS` 100 and `MACHINE_SERVICE_DISTANCE_KM` 500 (`machinery.ts:237, 657`); `machineHoursUntilService` = max(0, 100 − (engineHours − lastServiceEngineHours)) (lines 240–247); `machineServiceOverdue` checks hours or odometer ≥ 500 (lines 747–755). `MACHINE_ODOMETER_KM_PER_HOUR` 10 and `accumulateMachineOdometerKm` feed the km clock from field hours in every ruleset.
- **Service price.** `machineMaintenanceCostCents` = max(dealer condition-gain quote, NAV uplift from restoring condition to 100) (`machinery.ts:253–262`), so servicing cannot mint NAV.
- **Breakdown.** `breakdownHazard(machine, hours) = min(0.25, 0.01 + 0.15 × ((100 − condition)/100) × min(1, hours/10))` (lines 301–311). `machineBreakdownProbability` layers neglect uplift and cold risk, capping at **0.6** (lines 317–335). The Night pass uses `rollBreakdown` with a dedicated RNG coordinate; a failure stamps `outOfService: true`, `readyTick = readyTickAfterDays(clock.ticks, repairQuote.days)`, `repairTimeDays`, `partsStatus`, `workshopJobId` (`machinery-system.ts:476–510`).
- **Readiness days (source reality).** The breakdown quote uses `machineRepairQuote({conditionGain: 20, express:false, partsInStock, peakSeason, vendor:'dealer'})`. `repairDowntimeDays` = base 2 (gain ≤20) or 4, + parts delay (0 in stock / 5 peak / 2 otherwise), −1 if express, −1 if yard, floored at 1 (`machinery.ts:1011–1039`). So a breakdown is down 2 days in stock, 4 otherwise, or 7 at peak with parts ordered. This is the current authoritative formula; the prompt's shorthand "2 days (5 if condition <20)" is not literal in source.
- **Work-order pause.** A grounded, broken, or dry machine pauses its active/reserved order with a specific reason (`machinery-system.ts:531–602`), with notices naming `repair_machine`/`refuel`.
- **Night service.** `runScheduledMaintenance` emits `SERVICE_DUE` when due, then debits `machineMaintenanceCostCents` once, calls `repairMachine(machine, 100 − condition, 0)`, resets `lastServiceEngineHours`/`odometerKm`/`maintenanceScheduled` (`machinery-system.ts:2680–2776`). Insufficient cash defers with `MAINTENANCE_DEFERRED`.
- **Symbols.** `machinery.ts#machineHoursUntilService`, `#machineServiceOverdue`, `#machineMaintenanceCostCents`, `#breakdownHazard`, `#machineBreakdownProbability`, `#repairDowntimeDays`, `#machineRepairQuote`, `#readyTickAfterDays`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`; `machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`; `observe-alerts.ts` breakdown/service alerts.

## Entity-specific checks

- 100 engine-hours or 500 km triggers service; the odometer writer runs unconditionally every phase (F-EQ-02 resolved).
- Breakdown hazard cap 0.6 under neglect/cold; base curve matches prompt exactly.
- A breakdown sets `outOfService` with a readiness tick and pauses bound work; `schedule_maintenance`/`repair_machine` are the actionable recovery — especially costly with a 21-day replacement lead.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
