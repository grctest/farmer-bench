# Stage 4 - Tick wiring

Does `runTick` invoke the night runner at the correct phase boundary?

## What works

- `runTick` (`src/farmbench/engine/tick.ts:87-120`) advances the clock first (`advancePhase`), then runs each registered system with `completedClock` = the pre-advance clock (`:98-108`). There is no direct `runNightAutomations` call in `runTick` - the scheduler system owns it.
- The scheduler system runs at canonical slot 4 (`CANONICAL_SYSTEM_ORDER`, `tick.ts:33-50`) and calls `runNightAutomations` only when `completedClock.phase === 'night'` (`src/farmbench/engine/scheduler/index.ts:2233-2240`). Because each phase closes exactly once per day (`advancePhase`), the night runner fires exactly once per 365-day year per day - 365 times - at the Night -> Morning boundary.
- The ordering inside the scheduler system is the documented one: Night automations first, then the paused-order carry-over block, then queued dispatch, active progress and completion settlement (`scheduler/index.ts:2233-2460`; `lat.md/scheduler.md#Standing night automations`, `#Scheduling loop`).
- At that point `completedClock.phase === 'night'`, so every `advance*Night` helper's `clock.phase !== 'night'` guard passes and the effects are priced against the night that just closed.

## What is broken or missing

- The wiring is indirect: the prompt's "does runTick invoke the night runner" is answered "only through the scheduler system". That is correct architecture (the clock has no domain knowledge), but it means the night runner's phase boundary is enforced by the scheduler system's `completedClock.phase === 'night'` check alone. A future scheduler refactor that skipped a night tick would silently skip the runner, and `runTick` would not notice.
- Since Night is never prompted to the agent, the runner is never agent-triggered; it is purely a consequence of `end_phase` from evening or night.

## How to fix

- Add an invariant or telemetry assertion that a completed 365-day run has exactly 365 `lastAutomationNight`-style records (or a counter), so a skipped night pass is detectable.
- Keep the phase check beside the call (as now) and test it through `runTick`, not by calling the runner directly.

## Evidence

- `src/farmbench/engine/tick.ts:33-50,87-120`; `src/farmbench/engine/scheduler/index.ts:2233-2460`; `src/farmbench/engine/clock.ts:100-131`.
- `lat.md/simulation.md#Tick ordering`; `lat.md/scheduler.md#Standing night automations`.
- Runtime: not re-probed.
