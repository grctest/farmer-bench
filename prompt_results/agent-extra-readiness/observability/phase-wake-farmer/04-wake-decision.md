# Stage 4 - Wake decision

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.
**Contracts:** `lat.md/runner-internals.md#Phase advancement module`, `lat.md/simulation.md#Sleep and multi-day advance`, `lat.md/tools.md` (sleep clamps), `lat.md/core-primitives.md` (`absoluteRunDay` is the sleep-clamp coordinate).

## What works

- `src/farmbench/runner/phase-advance.ts#advanceSleepDays` is the live decision point, not a published helper:
  - immediate wake: if `interrupt === 'critical'` and `shouldWakeEarlyForAlerts(criticalWakeAlerts(run.state), 'critical')`, it returns `simulatedDays: 0` with `wakeReason: critical_alert` (phase-advance.ts 292-305);
  - morning wake: after each morning tick, while more days remain, it repeats the same check (331-347);
  - `interrupt: 'none'` is checked in both places, so it never wakes;
  - bankruptcy is checked before each step (310-319);
  - reflection windows are suppressed and counted rather than waking the agent (349-356);
  - a guard of `wakeInDays * MAX_END_DAY_TRANSITIONS` bounds a stuck clock (328-330).
- The caller is `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1651-1680), which also resets the phase round counters after a sleep, so the sleep is a real clock advance rather than a notice.
- The clock tool preview (`src/farmbench/tools/registry/clock.ts` 71-98) calls the same two helpers, so `wouldWakeNow`/`wakeTriggers` agree with the decision at the start of the sleep.
- Each simulated phase goes through `advanceInteractivePhase` -> `advanceSessionPhase` -> `endPhase` and `commitSessionPhase`, so skipped days are genuine simulation ticks, not a counter.

## What is broken or missing

### F04 - The sleep envelope's quiet fields describe the pre-sleep state (High)

- `nextState` is `result.state` (dispatcher.ts 1608). The `end_phase` handler is a pure preview that returns the input state unchanged (clock.ts 79-81), so `nextState` is the state before the sleep.
- The sleep branch then merges the tool's pre-sleep `quiet_day_hint` and computes `quietDay: quietDayHint(nextState) !== null` (dispatcher.ts 1665-1679) into the post-sleep outcome.
- Consequence: a sleep that starts quiet and wakes on a new critical alert returns both `wakeReason: critical_alert` and `quietDay: true` (and possibly a `quiet_day_hint` string) in the same envelope. After a 30-day sleep, the field describes the departure morning, not the wake morning. This is exactly the "advisory seam" the audit lens suspects.

### F10 - The horizon clamp cannot express "no days remain" (Low)

`clampSleepToHorizon` returns `{ ...request, wakeInDays: Math.max(1, remaining) }` (dispatcher.ts 859-871), while the plain-phase horizon guard deliberately exempts calls carrying `wake_in_days` (1400-1425). When `remaining <= 0` the clamp turns it into a one-day sleep, so a session already at its horizon can still advance one day past it. In a normal season attempt the loop stops at the horizon (attempt.ts 566-571), which makes this an edge/defensive bug rather than a routine one.

### F12 - `reflect: true` plus `wake_in_days` silently prefers sleep (Low)

`invokeToolCore` records the reflection request (1589-1597), but the sleep branch (1651-1680) runs `advanceSleepDays`, whose `advanceInteractivePhase` clears `reflectionRequested`/`reflectionEligible` (phase-advance.ts 256-266). The agent asked for a reflection window and got a sleep with no validation error.

## Fixes

- Compute `quietDay`/`quiet_day_hint` from `outcome.run.state` after the sleep, or drop them from the sleep envelope and label the preview explicitly.
- Make `clampSleepToHorizon` return `null` (no sleep) when `remaining <= 0`, and have the dispatcher reject with `LIMIT_REACHED`.
- Reject `reflect: true` together with `wake_in_days` in the `end_phase` handler.
- Add a deterministic dispatcher probe: quiet start, inject a critical pen/withdrawal condition on day 2, request a 5-day sleep, assert `simulatedDays < 5` and `wakeReason.reason === 'critical_alert'`; repeat with `interrupt: 'none'` and assert `simulatedDays === 5`.
