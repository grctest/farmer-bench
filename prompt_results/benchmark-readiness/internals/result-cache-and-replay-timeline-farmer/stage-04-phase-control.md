# Stage 04 — Phase control

## Promise

`advanceSessionPhase`, `advanceInteractivePhase`, `advanceSleepDays` and `MAX_END_DAY_TRANSITIONS` bound sleep and handle bankruptcy freeze correctly.

## Observed

`src/farmbench/runner/phase-advance.ts`:
- `MAX_END_DAY_TRANSITIONS` in `phase-controller.ts` is `PHASES.length + 1` = 5.
- `advanceSessionPhase` commits each completed phase through `commitSessionPhase` (two call sites).
- `advanceInteractivePhase` cascades evening→night→morning and sets reflection day/year when requested/eligible.
- `advanceSleepDays` checks bankruptcy before each step, wakes early on critical alerts only when `interrupt === 'critical'`, stops when mornings reach `wakeInDays`, suppresses reflection windows and counts them, and throws if the transition guard exceeds `wakeInDays * MAX_END_DAY_TRANSITIONS`.

Probe:
```
sleep 2 completed {"yearIndex":0,"day":3,"phase":"morning","ticks":8}
```
A two-day sleep advanced to day 3 morning with the expected eight ticks (4 phases × 2 days).

## Verdict

**Works.** Sleep bounds, critical wake and bankruptcy guard semantics are present.

## Fix

None.
