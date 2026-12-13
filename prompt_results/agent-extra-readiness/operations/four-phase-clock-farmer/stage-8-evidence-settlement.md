# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that 1460 canonical ticks hold, or is the count cosmetic?

## What works

- The tick count is not a free-floating label: every validated state must satisfy `clockAtTick(clock.ticks) == {yearIndex, day, phase}` (`src/farmbench/engine/state/invariants.ts:1236-1258`), so a tick that skipped or double-counted a phase is rejected at the next night close or snapshot read.
- The attempt manifest records `simulatedDays`, `phasesCompleted`, terminal `stateHash`, `navCents`, `navBasis` and `horizonDays` provenance (`src/farmbench/season/attempt.ts:342-350,542-602`; `src/farmbench/season/manifests.ts:46-48`).
- Persisted sessions write one day-log row per phase with `(day, phase, tick)` plus a snapshot at tick 0, every night, and in phase mode every phase (`src/farmbench/persistence/run-store.ts:1178-1210`), so the timeline is replayable.
- The attempt loop is horizon-bounded in absolute days: `while (absoluteRunDay(...) < targetAbsoluteDay)` with a guard that throws if provider days exceed the declared horizon (`src/farmbench/season/attempt.ts:498-530`).
- Score settlement carries a NAV basis (holding vs forced liquidation when bankrupt) so terminal value is never ambiguous (`src/farmbench/season/attempt.ts:551-563`; `README.md`).

## What is broken or missing

- **No assertion that a completed year is exactly 1460 ticks.** The horizon is expressed in days, and the evidence is derived counts. `phasesCompleted` counts provider phase windows (morning/afternoon/evening per day - night is simulated inside the evening advance), i.e. 1095 for 365 days, not 1460; a reader can mistake it for a tick count. `simulatedDays` can exceed `days` via `FB-01-01`. Nothing checks `clock.ticks == TICKS_PER_CROP_YEAR` at the end of year 0.
- **`FB-01-07` (Low): the year-boundary snapshot condition is off by one.** `commitPhaseImpl` snapshots when `tick === TICKS_PER_CROP_YEAR` (`src/farmbench/persistence/run-store.ts:1195-1201`), but commits carry the *completed* phase's tick (`src/farmbench/runner/phase-advance.ts:162-174`), so the night close of day 365 is tick 1459 and the condition fires at the following morning close (tick 1460, state already afternoon of day 1 year 1). Night closes always snapshot, so no state is lost - but the special case does not do what it reads like, and for year 1+ (tick 2920) it never fires.

## How to fix

- Assert at the end of a completed attempt: `session.run.state.clock.ticks - openingTicks === 4 * simulatedDays` and, for a one-year horizon, `simulatedDays === days`. Fail the attempt (or mark it non-rankable) on mismatch.
- Rename or re-document `phasesCompleted` as interactive phase windows, or add `ticksSimulated` to the manifest.
- `FB-01-07`: key the boundary snapshot on the completed clock (`completedClock.yearIndex === 0 && completedClock.day === 365 && completedClock.phase === 'night'`) or on `tick === TICKS_PER_CROP_YEAR - 1`, and use `tick % TICKS_PER_CROP_YEAR` for multi-year runs.

## Evidence

- `src/farmbench/engine/state/invariants.ts:1236-1258`; `src/farmbench/persistence/run-store.ts:1178-1235`; `src/farmbench/runner/phase-advance.ts:162-174`; `src/farmbench/season/attempt.ts:498-602`; `src/farmbench/season/manifests.ts:46-48`.
- `lat.md/simulation.md#Phase clock`; `lat.md/core-primitives.md#Calendar`.
- Runtime: not re-probed; no fixed-seed dispatcher probe was run in this audit.
