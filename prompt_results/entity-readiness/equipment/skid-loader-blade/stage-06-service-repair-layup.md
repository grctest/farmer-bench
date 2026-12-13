# Stage 6 - Service, repair and lay-up

Verdict: **Pass** (source-verified). Service clocks, repair pricing, cold-start risk and
lay-up operate on the blade's own fleet record.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| 100-hour service clock | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#machineHoursUntilService` | source-verified |
| 500 km service clock | `#MACHINE_SERVICE_DISTANCE_KM`, `#machineServiceOverdue`; odometer advanced by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` in every ruleset | source-verified |
| Overdue service refuses binding | `machineCapabilityVerdict` -> `DUE_SERVICE`, `enablingTool: schedule_maintenance` | source-verified |
| Maintenance resets and debits | `schedule_maintenance` (order 47) + `createMachinerySystem` completion | source-verified |
| Repair quote parts/labour/days | `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | source-verified |
| Cold-start risk | `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT = 0.25`; `COLD_START_REFUSED` with `refuel` | source-verified |
| Lay-up per machine with explicit codes | `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`: `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`INSUFFICIENT_FUNDS`/`MACHINE_BUSY`, 8,500c ledger line, stamps lay-up year/structure | source-verified |
| Night lay-up pass | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | source-verified |
| Laid-up blocks binding | `#machineLaidUpForYear` -> `MACHINE_LAY_UP` with `unlay_machine` | source-verified |

## Trace

`get_machinery_status` -> `schedule_maintenance`/`repair_machine`/`lay_up_machine`
-> engine writes on the blade record -> Night machinery pass -> invariants
(lay-up structure exists) -> status readback.

## Gaps

The phantom tank (`EQ-M2`) can raise a cold-start refusal against the blade; it is
recorded under stage 5.
