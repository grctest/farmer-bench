# Stage 5 — Cross the boundary

## Question

Does a bounded multi-day sleep actually carry the farm to and past day 365 while every simulated Night still commits, and does the persisted work-order state diff show TTL/caps/holds intact?

## Intended contract (docs)

`lat.md/simulation.md#Sleep and multi-day advance` (lines 37–41): "Sleep is the only tool path that can cross multiple days, and it is bounded and clamped"; `parseSleepRequest` parses intent and `MAX_END_DAY_TRANSITIONS` bounds cascades, with every simulated phase committing a snapshot. `lat.md/core-primitives.md#Calendar` fixes a 365-day crop year. `lat.md/simulation.md#Absolute day and horizons` is the reason a monotonic coordinate should exist.

## What works

- The bounded sleep is real and reachable: `end_phase` with `wake_in_days: 1-30` (`tools/registry/clock.ts:19-50`) routes through `invokeTool` → `parseSleepRequest` (`runner/phase-controller.ts:53-70`) → `advanceSleepDays` (`runner/phase-advance.ts:275`). The end-to-end probe used two bounded sleeps (12 hops to `0:350`, then 2 hops to `1:27`) with `interrupt: 'none'` and reached `1:27:morning` at `ticks: 1564` — four ticks per simulated day, i.e. every phase (including Night) advanced.
- State remained valid across the boundary: `assertStateInvariants(st)` returned `ok` after the cross-year diff.
- Persisted work-order fields did survive literally: `pausedDay: 350`, `pausedYearIndex: 0`, and `priority: 0` were unchanged in `WO-001`; nothing in the record was wiped by the year roll.

## What is broken or missing for an AI agent

- The *interpretation* of those fields resets. At `1:27`, true elapsed = 42 days (`absoluteRunDay(1,27) - absoluteRunDay(0,350)`), yet `pausedDays(order, 27) = 0` and `rawCropYearSubtraction = 27 - 350 = -323`. The 21-day auto-cancel in `index.ts:1032` uses that negative subtraction, so a pause that should have cancelled long ago is still live.
- The machine hold release that *did* occur happened only on the year-0 side (nights 356–365), so the diff is misleading: an agent inspecting `stale: true, machineId: null` at `1:27` cannot tell whether the 5-day hold fired correctly or the 21-day TTL failed.
- The sleep itself exposes no cross-year warning: `end_phase` returns `data.sleep` with days/interrupt/wake triggers (`clock.ts:85-98`) but nothing about elapsed absolute days or aging that crossed a boundary.
- The agent's resume tool still reports only the constant: `get_work_order_resume` at `1:27` returned `action: hold`, `decisionCode: WORK_ORDER_PAUSED`, `autoCancelPausedDays: 21` with no `pausedDays` or remaining TTL, so the view silently resets with the clock.

## Fix

1. In `advanceSleepDays` / `end_phase`, include `absoluteDayBefore`, `absoluteDayAfter`, and `crossedCropYearBoundary` in the sleep result data so the agent is told what happened.
2. Make the night carry-over pass operate on absolute days (stages 2–4), so the persisted diff shows a cancelled order and a released hold at the correct day rather than a live pause with a negative age.
3. Add `pausedDays`/`overdueDays` to the resume tool and to `WorkOrderObservation` so the post-boundary view is honest.

## Evidence citations

`clock.ts:19-50`; `phase-controller.ts:47-70`; `phase-advance.ts:275-322`; `scheduler/index.ts:1014-1124`; probes `e2e.ts` (`advance1`, `advance2`, `beforeBoundary`, `afterBoundary`, `trueElapsedDays: 42`, `rawCropYearSubtraction: -323`, `invariantAtEnd: ok`, `totalTicks: 1564`), `resumeAfter`.
