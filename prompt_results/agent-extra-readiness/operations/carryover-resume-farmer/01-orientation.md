# Stage 1 — Orientation

Question: does the agent see paused orders, their resume conditions and age in days?

## What works

- **source-verified** `engine/observe.ts:3767` publishes `Math.max(0, MACHINE_HOLD_DAYS - age)`
  for a paused order holding a machine, so the hold countdown is agent-visible.
- **source-verified** the order record carries `status` (`paused_weather|paused_operator|paused_zone_blocked`),
  `pausedReason`, `pausedDay`, `pausedYearIndex`, `resumeConditions`, `stale` and
  `overdueBumps`; `tools/registry/scheduler.ts:1296` returns `resumeConditions` on the order view.
- **source-verified** `pausedDays` (carry-over.ts:366) computes whole days on absolute run days, so a pause spanning the year boundary ages correctly.

## Gaps

- The pause age in days and the remaining days to the 21-day auto-cancel are not directly published; the agent sees the raw paused day and must subtract.

## Fix

- In `observe-views.ts`, add `pausedDays` and `autoCancelInDays: Math.max(0, AUTO_CANCEL_PAUSED_DAYS - pausedDays)` to each paused order view.
