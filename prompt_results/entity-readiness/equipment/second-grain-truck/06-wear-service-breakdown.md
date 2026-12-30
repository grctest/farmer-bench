# Stage 6 — Wear, service and breakdown

## Status

**Partially functional.** All three clocks (100 engine-hours, 500 km, condition
grounding), the breakdown hazard and per-unit out-of-service state are
implemented. The prompt's "5 days if condition < 20" rule is not implemented —
the live downtime is 2 days plus parts delay (SGT-F-08).

## Evidence matrix

| Requirement | Public tool / action | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol (evidence class) |
|---|---|---|---|---|---|---|---|---|---|
| 100 engine-hour service clock per truck ID | `schedule_maintenance`; `get_machinery_status` | `schedule_maintenance` phase `E`; `machineHoursUntilService(machine)`; `machineServiceOverdue` | `machineryToolEntries#schedule_maintenance` | sets `maintenanceScheduled: true`; Night `runScheduledMaintenance` repairs to condition 100 and resets `lastServiceEngineHours` | `createMachinerySystem` → `runScheduledMaintenance` only at `night` | `lastServiceEngineHours`, `engineHours`, `maintenanceScheduled`; per-machine | `SERVICE_DUE` notice + `shop:due_service:<machineId>` deadline (`observe-alerts.ts`), enabling `schedule_maintenance` | `repairs` debit / `cash` credit at Night, `machineMaintenanceCostCents` | `engine/machinery.ts#machineHoursUntilService`, `#machineServiceOverdue`, `engine/machinery-system.ts#runScheduledMaintenance` (source-verified) |
| 500 km service clock per truck ID | `schedule_maintenance`; `get_machinery_status` | `machine.odometerKm >= MACHINE_SERVICE_DISTANCE_KM (500)`; `applyMachineOdometer` runs unconditionally every tick | same | `odometerKm` increments at `MACHINE_ODOMETER_KM_PER_HOUR = 10`/h; service resets `odometerKm = 0` | `createMachinerySystem` every tick | `odometerKm` persisted; invariants | `dueInKm` in status, same `shop:due_service` deadline at ≥500 | same repair debit | `engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM`, `engine/machinery-system.ts#applyMachineOdometer` (source-verified) |
| Maintenance cost = condition-gain repair quote, floored at restored NAV | `schedule_maintenance` (cost preview) | `machineMaintenanceCostCents` | same | `max(dealerRepairQuoteCents(conditionGain=100−condition, false), NAV uplift)` | Night charges exact quote | once-only via `repairLedgerOnceKey`/`postOnceKeyedLedgerEntry` | status `hoursUntilService` | `repairs`/`cash` | `engine/machinery.ts#machineMaintenanceCostCents` (source-verified) |
| Breakdown hazard formula | automatic in Night wear | `breakdownHazard(machine, hours) = min(0.25, 0.01 + 0.15×((100−cond)/100)×min(1,hours/10))`; `machineBreakdownProbability` adds neglect + cold uplift and caps at **0.6** | `createMachinerySystem` | on failure: `outOfService: true`, `readyTick = ticks + repairQuote.days×4`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`; conditional spill; per-machine RNG (`machinery` stream) | `createMachinerySystem` | `outOfService`, `readyTick`, `repairResumeWorkOrderIds`, `partsStatus`, `repairTimeDays`, `repairVendor`; invariants check dates/bounds | `MACHINE_GROUNDED`/breakdown pause notice; status `outOfService`, `readyTick`, `repairTimeDays` | no ledger on breakdown; repair posts later | `engine/machinery.ts#breakdownHazard`, `#machineBreakdownProbability`, `engine/machinery-system.ts#createMachinerySystem` (source-verified) |
| Breakdown readiness 2 days (5 if condition < 20) | — | actual: `machineRepairQuote({conditionGain: 20, express: false, partsInStock, peakSeason, vendor:'dealer'})` → base 2 + parts delay (0/5/2), no condition<20 branch | — | `readyTick` uses that | — | — | — | — | `engine/machinery.ts#repairDowntimeDays` (source-verified) — SGT-F-08 |
| Pause only its bound work orders, other truck unaffected | `get_work_orders` / `resume_work_order` | `pauseWorkOrder` keyed to `operatingOrder` where `boundId === machine.machineId`; `broken` only contains that id | `createMachinerySystem` | marks only matching `workOrders` `paused_operator` and records `repairResumeWorkOrderIds` | `completeReadyRepairs` (every tick) resumes exactly those; operator/field/lease checks still apply | `workOrders.status` | paused order alert + `get_work_order_resume` | none | `engine/machinery-system.ts#createMachinerySystem`, `#completeReadyRepairs`, `engine/machinery.ts#pausedWorkOrderIdsForMachine` (source-verified) |
| Recovery via `schedule_maintenance` | `schedule_maintenance` → Night | only when service overdue; cash shortfalls leave `maintenanceScheduled: false` and `MAINTENANCE_DEFERRED` | `machineryToolEntries`; `runScheduledMaintenance` | service resets condition to 100 and service clocks | Night | notice | `MAINTENANCE_DEFERRED` notice; status shows `maintenanceScheduled` | `repairs`/`cash` | `engine/machinery-system.ts#runScheduledMaintenance` (source-verified) |

## Derived arithmetic

- 100 h at 10 km/h odometer = 1,000 km; the 500 km clock will usually fire
  before the hour clock for a truck (50 h ≈ 500 km at 10 km/h).
- Breakdown chance at condition 100: ~1% at full hours factor (the 0.15 term is
  zero); at condition 10 and 10 h: `min(0.25, 0.01 + 0.15×0.9) = 0.145`.
- Used truck starts at 2,000 h with 100 h remaining on its first service.

## Findings

- **SGT-F-08 (Low):** prompt's condition < 20 → 5-day downtime rule is absent.

## Assessment

The per-truck service, breakdown, pause and repair-resume loop is fully wired
at source, subject only to the timing-spec drift above.
