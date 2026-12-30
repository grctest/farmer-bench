# Stage 6 — Wear, service and breakdown

**Status: partial (condition degrades cooling; tank never accrues hours).**
Evidence class: `source-verified`.

## Live condition effects

- `machineWorkRateFactor(condition)` (`src/farmbench/engine/machinery.ts:362`) is
  read by `bulkTankCoolerCapacityCPerTick` (`dairy-operations.ts:540-546`):
  1.0 at ≥70, 0.8–0.9 at 40–69, 0 below `GROUNDED_CONDITION = 40`.
- `machineGrounded` (`machinery.ts:767`) returns true below 40;
  `bulkTankServiceable` (`dairy-operations.ts:514`) returns false, so a grounded
  tank blocks collection with `COOLER_UNAVAILABLE` and contributes zero cooling.
- `coldStartFailureRisk` / `machineColdExposureLossPct` reduce tank condition on
  exposed freezing nights (see stage 8), so a used (58-condition) tank starts
  slightly degraded (cooler factor ≈ 0.86) and cold exposure can ground it.
- `applyMachineWear` (`machinery.ts:252`) implements
  `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` with the
  `COLD_WEAR_MULTIPLIER = 4` cold factor; it is called only from the work-order
  wear pass in `createMachinerySystem`.

## Service, breakdown and the tank

- `machineHoursUntilService` (`machinery.ts:227`) uses `engineHours -
  lastServiceEngineHours` against `MACHINE_SERVICE_INTERVAL_HOURS = 100`;
  `machineServiceOverdue` also checks a 500 km odometer.
- `runScheduledMaintenance` (`machinery-system.ts:2829`) services any machine
  with `maintenanceScheduled` or `machineServiceOverdue`, i.e. crossings of
  100 h or 500 km, and `schedule_maintenance` refuses with `SERVICE_NOT_DUE`
  until one is due.
- `breakdownHazard` and `rollBreakdown` are called from the work-order wear
  pass (`machinery-system.ts:434,502`) and from the parlor collect path
  (`registry-livestock.ts:1861-1862`). **No caller rolls a breakdown for the
  bulk tank**: it is not a work-order machine and is not covered by the parlor
  hazard.

A `bulkTank` never executes a work order, so `engineHours` and `odometerKm`
stay 0 (and `applyMachineWear` is never called on it). Its condition therefore
changes only through cold exposure and explicit `repair_machine`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `schedule_maintenance`, `repair_machine`, `get_machinery_status`. |
| Reachable | Fail (service) | `schedule_maintenance` always returns `SERVICE_NOT_DUE` for a tank; no path adds hours/km. |
| Executed | Partial | Condition → cooling works; breakdown roll never executes for tank. |
| Effective | Pass | `machineWorkRateFactor` really changes tank cooling. |
| Observable | Pass | `get_machinery_status` publishes condition, hours, hoursUntilService, calibration. |
| Recoverable | Pass | `repair_machine` restores condition. |
| Settled | Pass | `withRecomputedResale` keeps condition/resale consistent. |

## Findings

- **F-TANK-05 (Medium):** the 100 h/500 km service loop and the breakdown roll
  are dead for the bulk tank because no tank action ever advances `engineHours`
  or `odometerKm` and no caller rolls `breakdownHazard` for it. The only live
  degradation is winter cold exposure and thermostat lapse.
