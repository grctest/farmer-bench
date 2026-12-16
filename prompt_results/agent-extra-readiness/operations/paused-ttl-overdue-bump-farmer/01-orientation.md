# Stage 1 — Orientation

Question: does the agent see paused/overdue status, day counters and resume rules before acting?

## What works

- **source-verified** the order record carries `status`, `pausedReason`, `pausedDay`,
  `pausedYearIndex`, `resumeConditions`, `stale`, `overdueBumps` and `dueDay`/`dueYearIndex`
  (`work-orders.ts` state type; view at `tools/registry/scheduler.ts:1296`).
- **source-verified** `observe.ts:3767` publishes the machine-hold countdown
  (`MACHINE_HOLD_DAYS - age`) and `:3770` publishes `overdueBumps`, so the agent sees the bump
  budget used.
- **source-verified** the observation carries deadlines (`DeadlineObservation`) for dated
  obligations.

## Gaps

- Days paused and days remaining before the 21-day auto-cancel are not published; the agent must compute them from `pausedDay`/`pausedYearIndex` and the clock.
- The overdue day count is not published either; `dueDay` plus the clock is the only source.

## Fix

- Add `pausedDays`, `autoCancelInDays`, `overdueDays` and `overdueBumpsRemaining` to each order view.
