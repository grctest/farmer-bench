# Stage 3 — Machine hold

Question: hold a machine so `MACHINE_HOLD_DAYS` is keyed and elapsing.

## What works

- `src/farmbench/engine/scheduler/carry-over.ts#isStale` returns `pausedDays(order, currentDay, currentYearIndex) > MACHINE_HOLD_DAYS`, and its live caller is the scheduler Night pass `src/farmbench/engine/scheduler/index.ts` line 1746 with `completedClock.day` and `completedClock.yearIndex` (source-verified). So the five-day hold is measured in absolute days across the boundary.
- `pausedDays` uses `absoluteRunDay(currentYearIndex, currentDay) - absoluteRunDay(order.pausedYearIndex, order.pausedDay)` when both year indices exist (lines 371–385).

## What is broken or missing

- With a missing `pausedYearIndex` the hold restarts at the boundary (F1).

## Evidence

- Source-verified: `carry-over.ts` lines 360–400; `scheduler/index.ts` line 1746.
