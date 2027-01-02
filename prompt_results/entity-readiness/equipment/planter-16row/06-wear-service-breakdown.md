# 06 — Wear, service and breakdown

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Tool / symbol | Evidence | Class |
|---|---|---|---|
| Wear math | `src/farmbench/engine/machinery.ts#applyMachineWear` | `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` per event | source-verified |
| Cold wear | `COLD_WEAR_MULTIPLIER = 4` | `wearFactor` uses 4 in freezing conditions vs 0.5 mild | source-verified |
| Weather wear | `weatherWearMultiplier` | mud ×2.5, frozen ×1.6, forced ×1.5 | source-verified |
| Service interval | `machineHoursUntilService` | `MACHINE_SERVICE_INTERVAL_HOURS = 100` engine hours; `MACHINE_SERVICE_DISTANCE_KM = 500` | source-verified |
| Scheduled service | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | charges `machineMaintenanceCostCents` (condition-gain repair quote, floored at restored NAV), heals condition, resets service hours/odometer; `MAINTENANCE_DEFERRED` when cash short | source-verified |
| Breakdown hazard | `breakdownHazard` | `min(0.25, 0.01 + 0.15 × ((100 − condition)/100) × min(1, hours/10))` | source-verified |
| Breakdown cap | `machineBreakdownProbability` | capped at 0.6 | source-verified |
| Breakdown effect | machinery-system tick | sets `outOfService`, `readyTick` and a repair quote; order pauses | source-verified |
| Grounding | `machineGrounded` / `GROUNDED_CONDITION = 40` | machine below 40 is grounded and cannot activate (`MACHINE_GROUNDED`) | source-verified |
| Rate factor | `machineWorkRateFactor` | 1 at condition ≥70, 0.8–0.9 in 40–69, 0 below 40 | source-verified |
| Rate-factor wiring | `src/farmbench/engine/scheduler/index.ts:1029,1126-1129` | applied to the **bound power unit**, and to `conditionScalingAttachment` **only for `till`/`weed`** | source-verified |
| Both wear | machinery-system tick | both the bound tractor and the working planter accrue wear | source-verified |
| Observation | `get_machinery_status` / `observe-alerts.ts` | `SERVICE_DUE`→`schedule_maintenance`, `MACHINE_GROUNDED`→`repair_machine` | source-verified |

## Trace

Working a plant order accrues `applyMachineWear` on the tractor **and** the
planter (with weather and cold multipliers), advancing `engineHours` and
recomputing resale. At 100 engine-hours since the last service the order
displays `SERVICE_DUE`; `schedule_maintenance` (or the Night job) calls
`runScheduledMaintenance` and posts the quote. `breakdownHazard` is rolled per
work window, and a hit sets the planter out of service with a `readyTick` and a
repair quote, pausing the order.

## Finding

- **F-P16-01** (Medium) — for `plant`, the planter's own condition is **not**
  multiplied into productive hours. `machine.condition` is the bound tractor;
  `conditionScalingAttachment` is computed only when `order.operation === 'till'
  || order.operation === 'weed'` (`engine/scheduler/index.ts:1029`). So a worn
  planter (condition 60 → factor 0.87) still works at the full tractor rate; the
  only writable consequence of a worn planter is breakdown probability and
  grounding. The prompt's claim that `machineWorkRateFactor` "reduces real acres
  completed" at 9 ac/h holds for the tractor, not the planter implement.

## Verdict rationale

Wear, cold/mud/frozen multipliers, the 100-hour service interval, the
breakdown hazard formula and grounding are all live and correct; the omission of
the planter's own condition from the rate is a real live gap.

## Implementation update (2026-12-30)

All findings tied to this stage are implemented and verified; see the "Implementation status" table in findings-and-fixes.md.
