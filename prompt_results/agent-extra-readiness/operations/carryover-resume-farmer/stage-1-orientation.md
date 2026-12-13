# Stage 1 - Orientation

Does the agent see paused orders, their resume conditions and age in days?

## What works

- `carryoverObservation` (`src/farmbench/engine/observe.ts:3130-3165`) lists every paused, overdue, or year-stale order with `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`, `bumpCap`, `autoCancelDays`, and `windowOpen`.
- The work-order observation slice carries `pausedReason`, `pausedDay`, `pausedYearIndex`, `resumeConditions`, `stale` and priority for non-terminal orders (`src/farmbench/engine/observe.ts:1651-1680`; `src/farmbench/engine/observe-views.ts:4183-4205`).
- `get_work_orders` returns raw order rows including `resumeConditions`, and `get_night_resume_plan` publishes the Night re-validation plan with per-order decisions, codes, reasons and enabling tools (`src/farmbench/tools/registry/scheduler.ts:1463-1510`).
- `get_work_order_resume` previews the resume decision for one order without mutating: `allowed`, `action`, `decisionCode`, `reason`, `sunkCostCents`, `autoCancelPausedDays` (`src/farmbench/tools/registry/scheduler.ts:1161-1225`).
- The prompt/tool surface names the pause and resume tools (`pause_work_order`, `resume_work_order`, `set_resume_conditions`, `activate_work_order`).

## What is broken or missing

- Age in days is presented per paused order, but the *deadline* is duplicated in prose: the observation carries `autoCancelDays` and `bumpCap` while the resume read carries `autoCancelPausedDays`, and the overdue horizon (`OVERDUE_AUTO_CANCEL_DAYS`) is not in the carryover view at all - the agent sees `overdueDays` but not the horizon it is racing.
- `machineHoldRemainingDays` is off by one against the actual release (stage 5, `FB-07-03`).

## How to fix

- Add `overdueAutoCancelDays` and `machineHoldExpiresDay` (absolute) to `carryoverObservation`, and derive all of them from the same constants the Night pass uses.

## Evidence

- `src/farmbench/engine/observe.ts:1651-1680,3130-3165`; `src/farmbench/engine/observe-views.ts:4183-4205`; `src/farmbench/tools/registry/scheduler.ts:1161-1225,1463-1510`.
- `lat.md/scheduler.md#Carry-over and resume`.
- Runtime: not re-probed.
