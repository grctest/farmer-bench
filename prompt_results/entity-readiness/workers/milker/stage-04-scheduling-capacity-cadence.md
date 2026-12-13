# Stage 4 - Scheduling, capacity and milking cadence

Stage verdict: **Partially functional**.

Parlor hours are budgeted in capacity, scale linearly with head, 2-3 milkings are possible across the day's phases, and fatigue accrues across sessions. The per-call hour charge is wrong: it prices a whole day of milking for one session.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Capacity budget | [[src/farmbench/engine/scheduler/capacity.ts]] `parlorHoursForState` (429-470) adds `parlorMilkingHours(herd.head, milkingsPerDay)` to the overhead reserve when a serviceable parlor exists. |
| Hours per 40 cows | [[src/farmbench/engine/machinery.ts#PARLOR_HOURS_PER_40_COWS]] = 2.5 (midpoint of 2-3 h), [[src/farmbench/engine/machinery.ts#parlorMilkingHours]] = `cows * 2.5 * milkings / 40` (443-458). |
| Per-call charge | `milkingHours = parlorMilkingHours(herd.head, herd.milkingsPerDay ?? 2)` at registry-livestock.ts:1313, charged to the seam at 1828.
| Cadence | `milkingsToday` increments once per successful collect, reset per day (registry-livestock.ts:1875-1886); milk accrues each phase (`productUnitsPerHead(...)/4`, livestock-tick-helpers.ts:490-555), so 2-3 collects across phases are possible. |
| Missed sessions | Night computes `missed = milkings - sessionsDone` (livestock-tick.ts:1024-1040). |
| Fatigue | `updateWorkerDay` / `dailyLaborCycle` (labor.ts:158-190; labor-system.ts:172-205). |

## Findings

- **MILK-02 (Medium)** - each collect call charges the whole day's parlor hours (`head * 2.5 *
  milkings / 40`): for 40 cows at 2x that is 5 h per call, so a normal 2-session day books 10 h
  instead of 5, inflating wages and fatigue and blocking later calls at the shift cap. The
  per-session cost should be `head * 2.5 / 40`.
