# Stage 04 — Scheduling, capacity and milking cadence

Prompt section 3.4.

Evidence class: **source-verified**.

## Evidence matrix

| Check | Result | Symbol | Evidence |
|---|---|---|---|
| Per-session hours | `milkingSessionHours(head) = ceil(head * 2.5 / 40)`; 40 cows → 2.5 h | `engine/machinery.ts#milkingSessionHours`, `#PARLOR_HOURS_PER_40_COWS` | source-verified |
| Day hours | `parlorMilkingHours(head, milkingsPerDay)` = session hours × sessions | `engine/machinery.ts#parlorMilkingHours` | source-verified |
| Linear in herd size | hours = head × 2.5 × sessions / 40 (0.01 h ceiling) | `engine/machinery.ts#unroundedParlorHours` | source-verified |
| Capacity reserve | `parlorHoursForState` sums day hours for every dairy herd with a serviceable parlor or `set_milking` robot; `get_action_capacity` deducts it (`milkingHoursReserved`) | `engine/scheduler/capacity.ts#parlorHoursForState`; `tools/registry/scheduler.ts#schedulerToolEntries` | source-verified |
| 2 vs 3 sessions | `setMilkingLivestock` accepts only 2 or 3 (`VALIDATION_ERROR` otherwise) | `tools/livestock/registry-livestock-husbandry.ts#setMilkingLivestock` | source-verified |
| 2–3 sessions schedulable | `manage_livestock` is phase `M/A/E`; milk accrues once per phase (`productUnitsPerHead` divides the daily yield by 4, added every tick in `updateLivestock`), so M+A (2×) and M+A+E (3×) each draw real milk | `engine/livestock-tick-helpers.ts#productUnitsPerHead`; `engine/livestock.ts#updateLivestock`; `tools/livestock/livestock.ts` | source-verified |
| Per-session hours cap | each collect checks `workerAvailable(worker, milkingSessionHours)` and `workerWithinDailyShiftCap`; a 3× 40-cow day is 7.5 h (< 12 h cap) | `engine/labor.ts#workerWithinDailyShiftCap` | source-verified |
| Missed milkings visible | `parlourCrew.milkingsMissed`, `manage_dairy missedMilkings`, Night `missedMilkings` | `engine/observe-views.ts`; `tools/registry/animal-care.ts`; `engine/livestock-tick.ts` | source-verified |
| Missed-milking penalty | Night `missed = milkings - min(milkings, milkingsToday)`; next-day yield ×0.85 per missed session; mastitis risk | `engine/livestock-tick.ts`; `engine/dairy-operations.ts#missedMilkingFactor`, `#mastitisRiskFromMissedMilking` | source-verified |
| Committed acceptance | tests reach `milkingsToday = 2` after a test-only refill (`replenishMilk`), which stands in for a phase tick between sessions | `tests/unit/entity-readiness/workers-milker.test.ts` (MK-09) | committed-artifact |

## Notes

- The cadence is reachable; the committed test's `replenishMilk` helper is a
  shortcut for the per-phase accrual, not evidence of an unreachable path.
- **MILK-08 (Medium):** fatigue does not accrue at these loads
  (`fatigueGainForHours` is 0 ≤8 h), and **MILK-09 (Medium):** the session
  occupancy gate `PARLOR_BUSY` is unreachable.
- **MILK-01 (Medium):** the stall cap bounds the cow count, not the session
  volume (see stage 09).

## Stage verdict

**Functional** for hours, capacity reservation, herd-size scaling and a 2–3×
cadence (source-verified).
