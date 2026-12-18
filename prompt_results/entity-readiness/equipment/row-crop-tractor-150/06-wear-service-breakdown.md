# Stage 6: Wear, service and breakdown

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `schedule_maintenance` entry and status readouts |
| Reachable | PASS | gate reads state hours/odometer, not caller values |
| Executed | PASS | Night `runScheduledMaintenance` posts and resets clocks |
| Effective | PASS | condition/resale restored, hours/km reset, cash debited |
| Observable and recoverable | PASS | `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, enabling `schedule_maintenance` |
| Settled and durable | PASS | one repairs/cash posting; invariants post-invoke |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Trace

`machineHoursUntilService` (`src/farmbench/engine/machinery.ts:240`) uses `MACHINE_SERVICE_INTERVAL_HOURS = 100` (`:237`); `machineServiceOverdue` (`:747`) also checks `odometerKm ≥ MACHINE_SERVICE_DISTANCE_KM = 500` (`:657`). `schedule_maintenance` (`src/farmbench/tools/registry/machinery.ts:1612`) refuses when not due with `SERVICE_NOT_DUE` and the two thresholds. Night `runScheduledMaintenance` (`src/farmbench/engine/machinery-system.ts:2680`) prices via `machineMaintenanceCostCents` (machinery.ts:253: condition-gain dealer quote floored at the NAV uplift), refuses to post when cash is short (`MAINTENANCE_DEFERRED`), restores condition through `repairMachine`, resets `lastServiceEngineHours`/`odometerKm`, and clears `maintenanceScheduled`. The odometer is accumulated on every tick (`applyMachineOdometer`, machinery-system.ts:2361), so the 500 km clock is reachable in every ruleset.

`breakdownHazard` (machinery.ts:301) = `min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))`; `machineBreakdownProbability` (`:317`) layers neglect and cold uplift, capping at 0.6. `rollBreakdown` (`:446`) draws on the seeded `machinery` stream. A breakdown sets `outOfService: true`, `readyTick` from `repairDowntimeDays` and `repairResumeWorkOrderIds`; bound orders pause with 'machine breakdown' and the observation names `repair_machine` and `activate_work_order` (`machinery-system.ts:476-509,553-569`; `lat.md/tools.md#Observations`). `machineGrounded` (`:722`) below 40 stops work and `machineWorkRateFactor` returns 0 (`:375-382`).

## Entity-specific checks

- Opening 5,800 h / 55 condition: service clock starts at last-service hours; hours accumulate from field work.
- A breakdown pause is non-destructive and resumable after `readyTick` via `completeReadyRepairs` (machinery-system.ts:1049).
- `get_machinery_status` publishes `hoursUntilService`, `dueInKm`, `outOfService`, `readyTick` and `grounded`.

## Findings

- No stage-specific open finding.

Back to the [pack index](README.md).
