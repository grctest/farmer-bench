# Stage 7: Wear, service and breakdown

**Stage verdict: Fully functional.** Evidence class: **source-verified**. Persona seed `mulcher-audit-seed-1`; no dispatcher probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `schedule_maintenance`, `repair_machine`, wear/status helpers public |
| Reachable | PASS | SERVICE_DUE notice names `schedule_maintenance` |
| Executed | PASS | Night pass applies wear, rolls breakdown, runs scheduled maintenance |
| Effective | PASS | hours/condition/resale and out-of-service persisted |
| Observable and recoverable | PASS | `machineHoursUntilService`, SERVICE_DUE, BREAKDOWN notices |
| Settled and durable | PASS | maintenance posts one repair quote; odometer/hours reset |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Wear formula:** `src/farmbench/engine/machinery.ts#applyMachineWear` computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1+overloadUplift))`, persists `condition` and `engineHours` via `withRecomputedResale` (lines 265–295). Cold factor 4 vs warm 0.5 in `machinery-system.ts` lines 438–440.
- **Service interval:** `MACHINE_SERVICE_INTERVAL_HOURS=100`, `MACHINE_SERVICE_DISTANCE_KM=500`; `machineHoursUntilService` (line 240) and `machineServiceOverdue` (line 747) count down truthfully from stored `engineHours`/`lastServiceEngineHours`/`odometerKm`.
- **Maintenance debit:** `machineMaintenanceCostCents` = condition-gain repair quote floored at NAV uplift (lines 253–262); `machinery-system.ts#runScheduledMaintenance` (lines 2680–2802) posts `repairs` debit / `cash` credit of that exact quote, resets condition to 100, `lastServiceEngineHours`, `odometerKm:0`, and clears `maintenanceScheduled`; insufficient cash defers with `MAINTENANCE_DEFERRED` and no partial posting.
- **Breakdown:** `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))` (lines 301–311); `machineBreakdownProbability` layers neglect/cold uplifts capped at 0.6 (lines 317–335); Night pass rolls `rollBreakdown` on a live tick (lines 476–510), sets `outOfService`, `readyTick`, `repairTimeDays`, `workshopJobId`, and emits a disclosed alert with `repair_machine` enabling path.
- **Odometer:** `applyMachineOdometer` runs every phase unconditionally (line 671) in all rulesets (F-EQ-02 resolved).
- **Evidence class:** source-verified.

## Entity-specific checks

- Wear formula and 100 h / 500 km service countdown are live; a breakdown fires on a live Night tick with a disclosed alert.
- `machineBreakdownProbability` cap 0.6; used-condition hazard higher at 58 than 100.
- `schedule_maintenance` is the actionable recovery path; breakdown pauses bound orders.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
