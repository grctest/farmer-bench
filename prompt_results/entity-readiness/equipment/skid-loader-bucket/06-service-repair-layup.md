# Stage 6 — Service, repair and lay-up

**Verdict: Fully functional (source-verified).** Evidence class:
`source-verified`.

## What is checked

The 100 engine-hour / 500 km service clock, `repairQuoteCents`, parts delays,
`coldStartFailureRisk`, and `lay_up_machine` / `applyMachineLayUp` operate on
`skid_loader_bucket`'s own condition and hours.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Service clock | `MACHINE_SERVICE_INTERVAL_HOURS = 100`, `MACHINE_SERVICE_DISTANCE_KM = 500`; `machineHoursUntilService(machine)` reads the bucket's `engineHours`/`lastServiceEngineHours`; `machineServiceOverdue` is true at 0 hours or odometer ≥ 500 | source-verified |
| Night service | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (Night): scheduled or overdue units are serviced; price `machineMaintenanceCostCents`; restores condition to 100 via `repairMachine`, resets `lastServiceEngineHours` and `odometerKm`, clears `maintenanceScheduled`; insufficient cash defers with `MAINTENANCE_DEFERRED`; `SERVICE_DUE` notice names `schedule_maintenance` | source-verified |
| Schedule tool | `schedule_maintenance` (order 47, phase `E`) sets `maintenanceScheduled` | source-verified |
| Repair quote | `src/farmbench/engine/machinery.ts#repairQuoteCents` (`resale × gain%`, express ×1.5) and `dealerRepairQuoteCents` (uses `realisticResaleValueCents`; leased uses `resaleValueAtCondition`); `machineRepairQuote` wraps parts/labour/days/vendor/resume ids | source-verified |
| Parts / downtime | `repairPartsDelayDays` (0 in stock, 5 peak season, 2 otherwise); `repairDowntimeDays` (base 2/4, express −1, yard −1, floor 1); `repair_machine` sets `outOfService` with `readyTick` and resumes persisted orders via `pausedWorkOrderIdsForMachine` | source-verified |
| Breakdown | `breakdownHazard(machine, hours)` = `min(0.25, 0.01 + 0.15 × (100-condition)/100 × min(1, hours/10))`; `machineBreakdownProbability` adds neglect and cold risk (cap 0.6); `rollBreakdown` seeded per machine/day/phase; breakdown pauses the order and records a spill | source-verified |
| Cold start | `coldStartFailureRisk(winterDiesel, freezing)` = 0 or `COLD_START_UPSET_PCT` (0.25); `coldStartRiskPct` persisted; `machineColdExposureLossPct` charges unstored overnight loss up to 6 nights/year; a bucket purchased new has `winterDiesel: false` from `loaderFuelStamp`; recovery is winter-diesel `refuel` or `lay_up_machine` | source-verified |
| Lay-up tool | `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` (provider-visible): requires covered, intact shed with free capacity (`coveredShedForLayUp`, `SHED_SQ_FT_PER_IMPLEMENT`), cash ≥ `MACHINE_LAY_UP_COST_CENTS` 8,500, machine not busy; posts one 8,500¢ repair/cash line; stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex = year+1`, `layUpStructureId`; explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`INSUFFICIENT_FUNDS`/`MACHINE_BUSY`; `unlay_machine` clears | source-verified |
| Night lay-up | `applyMachineLayUp` runs at Night; in freezing season idle serviceable machines are laid up automatically (subject to shed cover) and a `NO_COVERED_SHED` notice is posted once | source-verified |
| Gate | `machineLaidUpForYear` blocks binding/activation with `MACHINE_LAID_UP` and `unlay_machine` as enabling tool; cold exposure skips a protected machine whose shed still stands | source-verified |
| Persistence | all fields live on the bucket's own `MachineState`; `assertStateInvariants` rejects a `layUpStructureId` pointing at a missing structure | source-verified |
| Observation | `get_machinery_status` publishes `hoursUntilService`, `odometerKm`, `dueInKm`, `grounded`, `coldStartRiskPct`, `layedUp` flags; `observe-alerts` emits `due_service`, `machine:cold_start`, `machine:laid_up`, `machine:condition_service` with enabling tools (`schedule_maintenance`, `refuel`, `unlay_machine`, `repair_machine`) | source-verified |
| Ledger | maintenance, repair and lay-up each post balanced `repairs` / `cash` entries; `postOnceKeyedLedgerEntry` guards retries | source-verified |

## Findings

- **SLB-L3** (Low) — `applyMachineOdometer` is module-local despite the prompt
  note calling it exported (behaviour correct).
- **SLB-L5** (Low) — cold-start is a probability/alert, not a discrete refusal.
