# 03 — Machine hold

Stage goal: hold a machine on a paused order and watch `MACHINE_HOLD_DAYS = 5` elapse across the boundary.

## Source chain

- `src/farmbench/engine/scheduler/carry-over.ts:107` — `MACHINE_HOLD_DAYS = 5`.
- `carry-over.ts:408` — `isStale` returns `pausedDays(...) > MACHINE_HOLD_DAYS`.
- `carry-over.ts:425` — `releaseStaleMachine` clears `machineId` and sets `stale: true` while leaving the order paused.
- `src/farmbench/engine/scheduler/index.ts:2395` (Night carry-over block) calls `releaseStaleMachine(carried, completedClock.day, completedClock.yearIndex)` every Night.
- `src/farmbench/engine/observe.ts:5235` — observation reports `machineHoldRemainingDays = max(0, MACHINE_HOLD_DAYS - age)` while a machine is still bound.

## Probe result (seed 1)

`probe-year-boundary.seed1.out`:

| Clock | `pausedDays` | `machineId` | `stale` | `machineHoldRemainingDays` |
|---|---|---|---|---|
| year 0 day 360 (paused) | 0 | `row_crop_tractor_150` | `false` | 5 |
| year 1 day 2 (after 7-day sleep) | 7 | `null` | `true` | 0 |
| year 1 day 16 | 21 | `null` | `true` | 0 |

The release happened because `pausedDays` crossed the crop-year boundary (7 absolute days elapsed), not because the counter restarted at day 1. `pausedDays` is 7 at `yearIndex 1, day 2`, which only holds when `pausedYearIndex` is honoured.

## What works

- The machine hold ages on absolute run days and survives the boundary; the order stays paused and resumable with a new machine.
- `reassignStaleMachine` (`carry-over.ts:443`) is the documented recovery seam for binding a free machine before `resume_work_order`.

## What is broken or missing

- No issue with the hold itself. A stale order that the agent tries to resume without a new machine returns `NO_MACHINE` through `resume_work_order`, which is the intended recovery path.
- Note: the observation's `machineHoldRemainingDays` is `0` once released, so an agent cannot distinguish "hold just expired" from "hold never bound" except via `stale` on the work-order view.

