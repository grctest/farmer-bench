# 08 — Wear, service and breakdown

## Verdict for this stage

**Fully functional** on the source path.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Wear per period | `machinery.ts#applyMachineWear` (line 252) | `hours · wearFactor · 0.1`, scaled by weather & overload, capped 5 | source-verified |
| Weather multiplier | `weatherWearMultiplier` | 1 / 1.6 / 2.5 / ×1.5 forced | source-verified |
| Hours persisted | `applyMachineWear` | `engineHours` incremented (null initialised) | source-verified |
| Condition persisted | `applyMachineWear` | `condition` decreased, resale recomputed | source-verified |
| Service interval | `MACHINE_SERVICE_INTERVAL_HOURS = 100`; `machineHoursUntilService` (line 227) | `max(0, 100 − (engine − lastService))` | source-verified |
| Distance interval | `MACHINE_SERVICE_DISTANCE_KM = 500`; `machineServiceOverdue` (line 792) | overdue on hours or odometer | source-verified |
| Scheduled maintenance | `machinery-system.ts#runScheduledMaintenance` (line 2829) | Night debit via `machineMaintenanceCostCents`; resets clock | source-verified |
| Odometer | `machinery-system.ts#applyMachineOdometer` (line 2518) | runs unconditionally every phase | source-verified |
| Breakdown hazard | `machinery.ts#breakdownHazard` (line 288) | `min(0.25, 0.01 + 0.15·(1−cond/100)·min(1,h/10))` | source-verified |
| Breakdown roll | `rollBreakdown` | seeded `uniform` on `machinery` stream | source-verified |
| Neglect uplift | `machineryNeglectUpliftPct` | overdue hours → uplift | source-verified |
| Grounded | `machineGrounded` | condition < 40 | source-verified |
| Maintenance cost | `machineMaintenanceCostCents` | dealer quote floored by NAV uplift (no mint) | source-verified |
| Service alert | `schedule_maintenance` tool / `maintenanceScheduled` | surfaced; Night debits once | source-verified |

## Trace

1. Each work-order tick computes wear from `progressed.hours`, weather context and
   (for loaders) overload; `applyMachineWear` reduces condition and adds engine
   hours, recomputing resale via `withRecomputedResale`.
2. `machineHoursUntilService` counts down from 100 engine hours; the odometer
   tracks distance and flags overdue at 500 km.
3. At Night, `runScheduledMaintenance` runs for any machine with
   `maintenanceScheduled || machineServiceOverdue` and debits the published
   `machineMaintenanceCostCents`, then resets the service clock.
4. `breakdownHazard` evaluates per active order/window and `rollBreakdown` uses the
   seeded stream; a breakdown grounds the machine, and repair resumes paused work
   orders.

## Proposed regression scenarios

- **Positive:** 110 engine hours → `machineHoursUntilService` returns 0 → Night
  maintenance debits once and resets to 100.
- **Negative:** servicing an already-clean machine must not double-debit; a
  grounded unit must not dispatch.
