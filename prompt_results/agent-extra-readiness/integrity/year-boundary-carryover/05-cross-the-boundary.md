# Stage 5 - Cross the boundary

Use a bounded multi-day sleep to move to and past day 365.

## What works

- `parseSleepRequest` accepts only a safe integer `wake_in_days` in `(1, 30]`, and `advanceSleepDays` bounds a cascade to `wakeInDays * MAX_END_DAY_TRANSITIONS` transitions (`lat.md/simulation.md` sleep contract; `runner/phase-advance.ts#advanceSleepDays`). `MAX_END_DAY_TRANSITIONS` is `PHASES.length + 1` = 5, so a stuck clock cannot loop forever (`runner-internals.md#Phase control and reflection`).
- The clock arithmetic is continuous: `clockAtTick` maps ticks to `yearIndex = floor(daysElapsed / 365)` and `day = daysElapsed % 365 + 1` (`clock.ts:86-95`), so crossing the boundary is ordinary arithmetic.
- The pause/TTL/machine-hold/lifecycle readers all use the absolute day (stages 2-4, 7), so crossing the boundary is exactly the case they handle.

## What is missing

- `Y-02` (Low): in a standard 365-day attempt the horizon holds the clock. `clampSleepToHorizon` clamps a sleep request to `horizonEndAbsoluteDay` (`dispatcher.ts:838-850`), and an `end_phase` without `wake_in_days` at or past the horizon is rejected with `LIMIT_REACHED` ("attempt horizon reached", `dispatcher.ts:1320-1345`, `:1375-1395`). The session is created with `horizonEndAbsoluteDay: targetAbsoluteDay` (`season/attempt.ts:458`). At the edge the agent can just cross into the first phase of year 1, but cannot advance further, so a full "let TTL/caps/ages elapse past the boundary" probe needs a multi-year configuration (as the `multi-year-continuity-farmer` harness uses) or game mode where the horizon is absent (`horizonEndAbsoluteDay: null`, `dispatcher.ts:842`).
- No defect in the carryover math was found; the limitation is scenario reachability.

## Exact fix

For an audit probe, run the multi-year driver (`years > 1`) or a session without a horizon; no source change is required unless the benchmark wants the boundary probe inside a one-year attempt (then the horizon semantics, not the carryover code, would need revisiting).

## Verdict

The boundary is reachable at the edge of a one-year attempt and fully reachable in multi-year mode.
