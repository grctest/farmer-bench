# Stage 4 — Per-cut hours and the work-order binding

**Status: Partially functional — with a Critical hours reconciliation defect**
(source-verified only).

The per-cut hours seam exists and is wired to persisted worker hours, but it is
booked twice through two different formulas and it is neither crew-sized nor
bounded by the published shift/day caps in the daily-labor pass.

## Evidence matrix

| Requirement | Symbol | Current behaviour | Evidence |
|---|---|---|---|
| Per-cut hours from stem rate | `src/farmbench/engine/labor.ts#flowerCutBookedHours` | `acres × bunchesPerAcre × FLOWER_STEMS_PER_BUNCH[crop] / FLOWER_CUT_STEM_CUT_RATE` capped at 24 h (0 when non-positive). Only caller: `labor-system.ts:638`. | source-verified |
| Per-cut hours from acre rate | `src/farmbench/engine/labor.ts#flowerCutHoursForAcres` | `acres × FLOWER_CUT_HOURS_PER_ACRE[crop]` capped at 24 h; used at posting (`postFlowerCutLabour`) and as the lot value factor. | source-verified |
| Hours booked into worker day | `postFlowerCutLabour → updateWorkerDay` | adds hours to `payAccruedCents`, `fatigue`; writes daily seam via `recordOperatorHoursWorked`. | source-verified |
| Bounded by daily shift cap | `withinOperatorDailyShiftCap` (`labor.ts:589`) | `operatorHoursWorkedOnDay + choreHours + requestedHours <= shiftHours × 1.5`. Applied with `absoluteRunDay(...)`. | source-verified |
| Bounded by owner bands | `OWNER_OPERATOR_BANDS` | `max_hours_per_day` / overtime multiplier from `catalog/data/labour/labour.json`; per-cut hours literal 24 in `flowerCutBookedHours`/`flowerCutHoursForAcres` matches `MAX_DAILY_WORKED_HOURS`. | source-verified |
| Reconciliation with `HOURS_PER_ORDER_PHASE_TICK` | `labor-system.ts:630-650` | At interactive ticks the *whole* cut hours is added per tick (`cutHours > 0 ? cutHours : HOURS_PER_ORDER_PHASE_TICK`), not the per-tick constant. | source-verified |
| Crew size used | `HAND_HARVEST_LABOUR.cut_flowers.crewSize = 4`, `sunflower_flowers.crewSize = 3` | Not read by either hours helper: hours land on a single worker for the full acreage. | source-verified |
| `operatorHoursWorkedOnDay` agreement | `labor.ts:559` | Reads `workerSeams[].hoursWorkedToday` for the absolute day; scheduler per-tick and posting both write it. | source-verified |

## Trace

1. `runScheduler` progresses a harvest order; per progressed order it calls
   `recordOperatorHoursWorked(next, operatorId, entry.hours, workedDay)`
   (`scheduler/index.ts:1593`).
2. `runScheduler` completes the order (same tick or a later tick) and calls
   `applyCropWorkOrderCompletion` → `applyFlowerHarvestCompletion` →
   `postFlowerCutLabour`, which independently calls `updateWorkerDay` with
   `flowerCutHoursForAcres(crop, acres)` and `recordOperatorHoursWorked` with
   the same hours again.
3. `createLaborSystem`/`dailyLaborCycle` runs every interactive tick and adds
   `orderHoursByOperator` = `flowerCutBookedHours(crop, order.acres, stand.biologicalYieldPerAcre)`
   for every active/paused_operator harvest order (`labor-system.ts:626-649`).
   This is recomputed and added on **each** tick the order is active.
4. At Night, `bookedHours = max(operatorHoursWorkedOnDay(...), rawHours)` feeds
   `dailyLaborCycle` and the injury roll.

Illustrative arithmetic (source-derived, not runtime):

- 1 acre `cut_flowers`, 8,000 bunches/ac, 10 stems/bunch ⇒ 80,000 stems ⇒
  `80000 / 2500 = 32 h`, capped to **24 h** on one worker while the published
  crew size is 4 (the intended crew load is 4 × 12 = 48 crew-hours).
- A harvest order that is active on three ticks adds 24 + 24 + 24 = 72 h of
  order hours in `dailyLaborCycle`, plus the posting's 12 h, before any cap.
- `flowerCutHoursValueFactor(12) = 24 / (24 + 12) = 0.667` — the same `bookedHours`
  that was over-accrued also cuts the lot value by a third.

## Finding

FCC-08 (Critical): per-cut hours saturate at 24 h on a single worker, ignore
crew size, and are re-added on every active tick of the harvest order; the
completion posting then books the acreage rate again, so the crew-hour / wage
ledger is not reconciled with `HOURS_PER_ORDER_PHASE_TICK` or
`operatorHoursWorkedOnDay`.

## Fix (exact)

- In `src/farmbench/engine/labor-system.ts#dailyLaborCycle`, replace the
  per-tick `flowerCutBookedHours` branch with the published per-tick constant
  `HOURS_PER_ORDER_PHASE_TICK` and let the single completion posting own the
  per-cut hours; or divide the cut hours by the number of ticks the order is
  expected to take. Do not add the full cut hours on every tick.
- In `src/farmbench/engine/labor.ts#flowerCutBookedHours` and
  `#flowerCutHoursForAcres`, divide by `HAND_HARVEST_LABOUR[crop].crewSize`
  (or return a `{ hoursPerWorker, crewSize }` record) and use `crewSize` from
  `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR`.
- In `postFlowerCutLabour`, record hours against every crew member (or use the
  per-worker share) and assert
  `operatorHoursWorkedOnDay + hours <= OWNER_OPERATOR_BANDS.maxHoursPerDay`.

## Regression scenarios

- **Positive:** a 1-acre `cut_flowers` harvest on a 4-person crew books 12 h/ac
  spread as 4 × 3 h (or 12 h per worker share) exactly once, and the sum of
  `workerSeams[].hoursWorkedToday` equals the posting hours.
- **Negative:** a 4-tick harvest order must not accrue more than the published
  per-cut total; a second replay of the same posting key must not add hours.
