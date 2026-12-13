# Stage 8 - Wear, service and breakdown

Verdict: **Pass** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Wear from worked hours and weather | `src/farmbench/engine/machinery.ts#applyMachineWear` (capped at 5 points per pass), `#weatherWearMultiplier`; called in `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | source-verified |
| Hours and condition persist | `engineHours`, `condition`, `mudWorkHours`, `weatherWearDeltaPct` written through `#withRecomputedResale` | source-verified |
| 100-hour service clock | `#MACHINE_SERVICE_INTERVAL_HOURS`, `#machineHoursUntilService` | source-verified |
| 500 km clock | `#MACHINE_SERVICE_DISTANCE_KM`, `#machineServiceOverdue`; `#applyMachineOdometer` in every ruleset | source-verified |
| Overdue service has a live consequence | `machineCapabilityVerdict` -> `DUE_SERVICE` with `schedule_maintenance` | source-verified |
| Scheduled maintenance costs and resets | `schedule_maintenance` handler + Night completion | source-verified |
| Breakdown hazard on a live tick with alert | `#breakdownHazard`, `#rollBreakdown`; out-of-service and paused order are observable via `get_machinery_status` and `buildObservation` | source-verified |

## Trace

Scheduler progress -> `createMachinerySystem` wear/breakdown -> condition/resale/outOfService/readyTick -> paused order -> observation -> `repair_machine`.

## Gaps

None.
