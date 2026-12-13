# Stage 5 - Phase commit

Does each boundary settle its work exactly once as the clock crosses it?

## What works

- One clock step is one `runTick`: the clock advances first, then each system runs with `completedClock` = the pre-advance clock (`src/farmbench/engine/tick.ts:98-108`), so systems price the phase that just closed, exactly once per tick.
- The phase commit rides the same step: `advanceSessionPhase` captures `completedClock = run.state.clock`, calls `endPhase(...)`, and commits `(completedClock.day, completedClock.phase, completedClock.ticks)` through `commitSessionPhase` (`src/farmbench/runner/phase-advance.ts:109-176`).
- Commit is idempotent at the store: `appendDayLogImpl` looks up an identical `(run_id, day, phase, tick, payload_json)` row and returns it instead of inserting a second timeline row (`src/farmbench/persistence/run-store.ts:1213-1235`).
- The evening boundary intentionally settles two phases in one tool call: `advanceInteractivePhase` advances evening -> night, then night -> morning, each through its own `advanceSessionPhase` commit (`src/farmbench/runner/phase-advance.ts:229-271`). No phase is skipped or double-counted; the two rows carry distinct ticks.
- Reflection is a separate, non-clock window: it is committed by `persistReflectionResolution` with `phase: 'reflection'` and `day` = the day being reflected (`src/farmbench/runner/phase-advance.ts:178-226`), either on `end_day` (`src/farmbench/runner/dispatcher.ts:1398-1405`) or on budget closure (`src/farmbench/runner/dispatcher.ts:791-796`). Once committed, `reflectionPhase` is cleared so a second close cannot re-commit.
- No commit is fabricated when the clock cannot move: a bankrupt `endPhase` returns the run unchanged (`src/farmbench/engine/facade.ts:340-342`), and `advanceSessionPhase` returns before committing when `advanced === run` (`src/farmbench/runner/phase-advance.ts:133-135`).
- The state invariant gate also runs on the night close (or `validateAlways`), reconciling tick/day/phase (`src/farmbench/engine/facade.ts:333-339`, `src/farmbench/engine/state/invariants.ts:1236-1258`).

## What is broken or missing

- **Commit depends on a persistence sink.** Without `session.persistence` there is no day-log commit at all (`src/farmbench/runner/phase-advance.ts:133-135`, `src/farmbench/runner/session-commit.ts:92`). Season attempts do open a run store when a data dir is configured (`src/farmbench/season/attempt.ts:437-454`), so the benchmark path commits; bare engine/play sessions do not. This is a deployment fact, not a clock bug, but it means "every phase commits" is only true for persisted sessions.
- **The reflection row's coordinate mixes clocks.** It is written with the reflected day but the post-advance tick (`src/farmbench/runner/phase-advance.ts:204-225` uses `session.run.state.clock.ticks`). That is not a double count, but a day/phase/tick triple that `clockAtTick` would not reconstruct - worth deciding deliberately.
- **Validation is night-only by default**, so a tick/day/phase disagreement introduced in morning/afternoon/evening is only caught at the night close or on snapshot reads (`src/farmbench/engine/facade.ts:333-339`). Documented, but relevant to exactly-once confidence.

## How to fix

- If the reflection row is meant to be clock-addressable, store the tick at which the reflection window opened (the morning tick) instead of the current tick, or add an explicit `windowOpenedTick`.
- Consider asserting in the attempt loop that the number of committed phase rows equals `4 * simulatedDays` (plus reflection rows), so a missed commit fails the attempt instead of passing as evidence.

## Evidence

- `src/farmbench/runner/phase-advance.ts:109-271`; `src/farmbench/runner/session-commit.ts:84-117`; `src/farmbench/persistence/run-store.ts:1178-1235`.
- `src/farmbench/runner/dispatcher.ts:791-815,1398-1445,1509-1608`.
- `src/farmbench/engine/tick.ts:87-120`; `src/farmbench/engine/facade.ts:301-351`.
- `lat.md/simulation.md#Tick ordering`; `lat.md/simulation.md#Sleep and multi-day advance`.
- Runtime: not re-probed.
