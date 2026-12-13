# Stage 6 - Service, repair and lay-up

Verdict: **Pass** (source-verified). Service clocks, repair pricing, cold-start risk
and lay-up operate on the forks' own fleet record.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| 100-hour clock | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#machineHoursUntilService` | source-verified |
| 500 km clock | `#MACHINE_SERVICE_DISTANCE_KM`, `#machineServiceOverdue`; `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` every ruleset | source-verified |
| Overdue refuses binding | `machineCapabilityVerdict` -> `DUE_SERVICE`, `schedule_maintenance` | source-verified |
| Maintenance resets/debits | `schedule_maintenance` + Night completion | source-verified |
| Repair quote | `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | source-verified |
| Cold start | `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`; `COLD_START_REFUSED` -> `refuel` | source-verified |
| Lay-up per machine | `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` (explicit codes, 8,500c line, year/structure stamps) | source-verified |
| Night lay-up | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | source-verified |
| Laid-up blocks binding | `#machineLaidUpForYear` -> `MACHINE_LAY_UP`, `unlay_machine` | source-verified |

## Trace

`get_machinery_status` -> `schedule_maintenance`/`repair_machine`/`lay_up_machine`
-> engine writes -> Night machinery pass -> invariants -> readback.

## Gaps

The phantom tank (`EQ-M2`) can trigger an implement cold-start refusal; recorded in stage 5.
