# Stage 4 — Tick wiring

Question: does `runTick` invoke the night runner at the correct phase boundary?

## What works

- **source-verified** `runTick` (engine/tick.ts:104-148) advances the clock first, then runs
  systems with `completedClock` = the pre-advance clock, so a system sees the phase that just
  closed.
- **source-verified** the `scheduler` system (`engine/scheduler/index.ts#createSchedulerSystem`)
  calls `runNightAutomations` exactly when `completedClock.phase === 'night'`
  (scheduler/index.ts:2310-2317), i.e. once per day at the Night boundary, with the tick seed.
- **source-verified** `scheduler` sits after `events` and before `agronomy` in
  `CANONICAL_SYSTEM_ORDER` (tick.ts:26-43), so Night automation runs before the same tick's
  agronomy/livestock/markets/finance systems, matching the documented Night ordering.
- **source-verified** the return is `{ state, executions: [] }` on non-night phases, so no
  automation runs at other phases.

## Gaps

None found.

## Fix

None.
