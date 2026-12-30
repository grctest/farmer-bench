# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional** — condition wear, the 100 h/500 km
service clock, breakdown hazard, the tillage structural-break curve and the
work-rate factor are all live in the machinery tick.

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Wear formula | `engine/machinery.ts#applyMachineWear` | `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1 + loaderOverload))`; condition floor 0; resale recomputed | source-verified |
| Seasonal wear factor | `engine/machinery-system.ts` tick + `COLD_WEAR_MULTIPLIER` 4 | `wearFactor = (freezing ? 4 : 0.5) × (1 + fuelQuality) × (1 + foulingUplift)`; freezing is `isFreezingSeason(day, soilTempC)` | source-verified |
| Fouling uplift | `engine/machinery.ts#implementFoulingPct` / `foulingWearUpliftPct` | up to +10 % wear for a working tillage implement with a stale cleanout | source-verified |
| Wear charges cash? | `engine/scheduler/index.ts#postWorkOrderCosts` | `wearCents = wearHoursValue × 100` is posted as `repairs`/`cash` while the tank burn is separate | source-verified |
| Service clock | `engine/machinery.ts#machineHoursUntilService` (100 h), `MACHINE_SERVICE_DISTANCE_KM` 500, `machineServiceOverdue` | `DUE_SERVICE` blocks activation and capability; Night `runScheduledMaintenance` services overdue or explicitly scheduled machines | source-verified |
| Service price | `engine/machinery.ts#machineMaintenanceCostCents` | condition-gain repair quote floored at the NAV uplift, so service cannot mint NAV; `MAINTENANCE_DEFERRED` if cash is short | source-verified |
| Service scheduling | `tools/registry/machinery.ts#schedule_maintenance` | only when due; `SERVICE_NOT_DUE` otherwise; sets `maintenanceScheduled` | source-verified |
| Breakdown hazard | `engine/machinery.ts#breakdownHazard` | `min(0.25, 0.01 + 0.15 × ((100 − cond)/100) × min(1, hours/10))`, 0 at 0 h | source-verified |
| Combined hazard cap | `engine/machinery.ts#machineBreakdownProbability` | neglect and cold risk added, total capped at 0.6 | source-verified |
| Tillage structural break | `engine/machinery-system.ts#tillageImplementBreakageHazard` (~0.12 cap, deep_till higher) | Night roll keyed by implement id; `IMPLEMENT_STRUCTURAL_BREAK` notice with `repair_machine` | source-verified |
| Work-rate factor | `engine/machinery.ts#machineWorkRateFactor` | 1 at ≥70, 0.8–0.9 in 40–69, 0 below `GROUNDED_CONDITION` 40 | source-verified |
| Grounding stop | `createMachinerySystem` grounded set + `machineGrounded` | a unit crossing below 40 mid-order is paused with `MACHINE_GROUNDED` | source-verified |

## End-to-end trace

1. **Exposed** — wear and service are engine effects, observable via
   `get_machinery_status` (condition, engineHours, hoursUntilService,
   `grounded`); `schedule_maintenance` is the enabling tool.
2. **Reachable** — the subsoiler is worn by the passes, then service is due at
   100 engine hours or 500 km (odometer 10 km/h) and blocks further binding
   until serviced.
3. **Executed** — the Night machinery tick applies `applyMachineWear` and
   `applyMachineOdometer`; `runScheduledMaintenance` services due machines at
   Night; a breakdown/structural break pauses the active order.
4. **Effective** — a 13.5 h pass at mild conditions adds
   13.5×0.5×0.1 = 0.675 condition points on the 100-condition subsoiler; a
   freezing pass adds 13.5×4×0.1 = 5.4, but is refused by trafficability
   unless forced; a condition-50 subsoiler works at 0.833 rate and the
   tractor's own condition also scales progress.
5. **Observable** — `SERVICE_DUE` and `MACHINE_GROUNDED` notices/alert name
   `schedule_maintenance`/`repair_machine`; the `due_service` deadline is in
   the observation.
6. **Settled** — service debits `repairs`/`cash` once, restores condition and
   resets the hour/odometer clocks; a breakdown posts a repair quote with a
   ready tick; the condition write recomputes `resaleValueCents`.
7. **Repeatable** — the service/odometer resets next interval; breakdown rolls
   are seeded per machine-day-phase and reproduce on replay.

## Notes

- The subsoiler's own condition is propagated into the scheduler's productive
  hours (both the tractor and the attached implement are multiplied), and into
  the till completion's `conditionFactor` for surface compaction — but not
  into deep-compaction relief (SUB-02).
- Service cannot be scheduled early (`SERVICE_NOT_DUE`), which is correct.
