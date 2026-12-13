# Stage 6 - Service, repair and lay-up

Verdict: **Pass** (source-verified). The 100-hour / 500-km service clock,
repair quoting, parts delays, cold-start risk and lay-up all read and write the
bucket fleet record's own condition, hours and odometer.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| 100 engine-hour service clock | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS = 100`, `#machineHoursUntilService` | source-verified |
| 500 km service clock | `#MACHINE_SERVICE_DISTANCE_KM = 500`, `#machineServiceOverdue`; odometer advanced every ruleset by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | source-verified |
| Overdue service refuses binding | `machineCapabilityVerdict` returns `DUE_SERVICE` with `enablingTool: schedule_maintenance` | source-verified |
| Scheduled maintenance resets the clock and debits the cost | `schedule_maintenance` handler (registry machinery.ts order 47) sets `maintenanceScheduled`; `createMachinerySystem` completes it and resets `lastServiceEngineHours` | source-verified |
| Repair quote prices parts/labour/days | `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#machineRepairQuote`; used by `repair_machine` / `repair_structure` entries in `src/farmbench/tools/registry/machinery-repair.ts` | source-verified |
| Cold-start risk applies | `#coldStartFailureRisk` with `#COLD_START_UPSET_PCT = 0.25`; `machineCapabilityVerdict` returns `COLD_START_REFUSED` with `enablingTool: refuel` | source-verified |
| Lay-up per machine | `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`: `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`INSUFFICIENT_FUNDS`/`MACHINE_BUSY`, one 8,500c ledger line, stamps `laidUp`/`layUpYearIndex`/`layUpStructureId` | source-verified |
| Night lay-up pass | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` runs in the freezing season, charges the same cost, and is blocked by failed/full sheds | source-verified |
| Laid-up machine cannot bind | `#machineLaidUpForYear` -> `MACHINE_LAY_UP` with `enablingTool: unlay_machine` | source-verified |

## Trace

`get_machinery_status` (hours, odometer, parts, repair vendor/days, cold risk) ->
`schedule_maintenance` / `repair_machine` / `lay_up_machine` -> machinery engine
mutations on the bucket record -> Night `createMachinerySystem`
(`completeReadyRepairs`, `applyMachineOdometer`, `applyMachineLayUp`) ->
`assertStateInvariants` (lay-up structure reference validated) ->
`get_machinery_status` / `buildObservation` readback.

## Gaps

The attachment's phantom 70 L tank (`EQ-M2`, stage 5) puts it into the fuel
regime, so cold-start refusal can be raised against an implement that has no
engine. That is recorded under stage 5 rather than duplicated here.
