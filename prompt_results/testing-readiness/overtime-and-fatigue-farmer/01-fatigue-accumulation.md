# Fatigue accumulation and recovery

Covers `lat.md/machinery-labor.md#Labor` (committed-artifact) against source
(source-verified).

## Gain

`fatigueGainForHours` (`src/farmbench/engine/labor.ts:163`) throws for negative or non-finite
hours and returns `min(100, 5 × max(0, hours − 8))`. An eight-hour day is free; a twelve-hour
day adds 20; a twenty-hour day adds 60; the total is capped at 100.

## Gate

`workerAvailable` (`labor.ts:491`) refuses a hand who is not employed, injured, ill, on
approved time off, at fatigue ≥ 90, or asking for more than `shiftHours × 1.5` hours.

## Recovery

`NIGHT_FATIGUE_RECOVERY_POINTS` is 12 (`labor.ts:363`), applied at Night to every surviving
employed hand; night-work exposure is charged separately. So repeated long days outrun
recovery and eventually lock a hand out at the 90-point cutoff.

## Daily cap

`workerWithinDailyShiftCap` (`labor.ts:548`) and `withinOperatorDailyShiftCap` (`:562`) sum
today's chore hours from the worker seam and refuse a new assignment that would exceed the
1.5× band. Chore, care, milking, soil-sampling and flower-cut hours all record through
`recordOperatorHoursWorked`, so no tool has a private overtime lane.

## Observed outcome

Overtime is real work with a real fatigue price, and unlimited overtime is refused once the
hand is exhausted or the day's band is spent.
