# Stage 6 - Multi-day sleep

Does an advance that spans several days still trigger each intervening phase commit?

## What works - the suspected seam is not present

Live path: `end_phase` tool (`src/farmbench/tools/registry/clock.ts:14-108`) returns the state unchanged; `invokeToolInternal` then parses `wake_in_days`/`wakeInDays` with `parseSleepRequest` (`src/farmbench/runner/phase-controller.ts:53-70`), clamps to the session horizon (`src/farmbench/runner/dispatcher.ts:838-850`), and calls `advanceSleepDays` (`src/farmbench/runner/phase-advance.ts:294-382`).

- Sleep does not jump the clock. The loop repeatedly calls `advanceInteractivePhase(session, current, current.state.clock.phase)` (`src/farmbench/runner/phase-advance.ts:327-331`), which is the same cascade used by `end_phase`, and each phase goes through `advanceSessionPhase` -> `endPhase` -> `runTick` -> `commitSessionPhase`.
- Evening still flows through night: `advanceInteractivePhase` advances evening -> night and then night -> morning (`src/farmbench/runner/phase-advance.ts:244-255`), committing both rows.
- A day is exactly four ticks: from morning, morning->afternoon, afternoon->evening, evening->night->morning. Starting mid-day, the loop counts each morning reached as one simulated day (`:338-339`), so `wake_in_days = N` ends at morning of day D+N and consumes exactly N*4 - (phases already elapsed) ticks... in fact exactly N*4 ticks from morning, and N days of absolute run day from any start.
- Wake reasons are real: immediate critical alert wakes with zero days (`:299-312`), bankruptcy is checked before stepping because the clock freezes (`:318-326`), a critical alert after a morning wakes early (`:340-354`), and `interrupt: 'none'` never wakes (`src/farmbench/engine/realism/zone-observation.ts:110-116`). Stuck-clock guard: `guard > wakeInDays * MAX_END_DAY_TRANSITIONS` throws (`:335-337`).
- Reflection windows are suppressed, not silently lost: `reflectionsSkipped` is counted and returned in the envelope (`:356-366`, `src/farmbench/runner/dispatcher.ts:1581-1593`).

## What is broken or missing

- **`FB-01-01` (Medium): sleep can overshoot the attempt horizon by a full day.** `clampSleepToHorizon` computes `remaining = horizonEndAbsoluteDay - current` and, when `remaining < wakeInDays`, returns `wakeInDays: Math.max(1, remaining)` (`src/farmbench/runner/dispatcher.ts:838-850`). At or past the horizon (`remaining <= 0`) that yields 1, and `advanceSleepDays` with 1 advances a full day, crossing the horizon the season set to stop at (`src/farmbench/season/attempt.ts:426-430,458`). The resulting `simulatedDays` is not upper-clamped (`src/farmbench/season/attempt.ts:542-547`), so an attempt can report more days than `days` and feed an inflated `horizonDays` into stewardship (`:594`).
- **`FB-01-03` (Low): `wake_in_days = 1` is accepted and echoed as a sleep but is not a sleep.** The tool validates 1-30 (`src/farmbench/tools/registry/clock.ts:38-50`) and the envelope reports `sleep.days = 1`, but `parseSleepRequest` returns null for `<= 1` (`src/farmbench/runner/phase-controller.ts:61`), so the dispatcher takes the single-phase branch (`src/farmbench/runner/dispatcher.ts:1595-1604`). An agent asking to sleep one day gets one phase (quarter day) with a response that says days: 1.
- Alias asymmetry: the horizon hold for plain `end_phase` keys only on the snake_case `wake_in_days` (`src/farmbench/runner/dispatcher.ts:1322-1333`), so a camelCase `wakeInDays` sleep is held (rejected) at the horizon in evening/night while a snake_case sleep is clamped (and can overshoot). Both spellings are otherwise accepted.

## How to fix

- `FB-01-01`: in `clampSleepToHorizon`, when `remaining <= 0` return a zero-day request (or reject with `LIMIT_REACHED`), and treat `wakeInDays <= 1` as "no sleep" in the sleep branch; clamp to `Math.max(0, remaining)`. In `executeAttemptInner`, assert `simulatedDays <= days` and `absoluteRunDay(...) <= targetAbsoluteDay`.
- `FB-01-03`: either reject 1 in the `end_phase` schema (minimum 2) or make `parseSleepRequest` treat 1 as a one-day sleep; either way make the envelope's `sleep.days`/`simulatedDays` agree.
- Alias: read the horizon guard through `parseSleepRequest(args) !== null` instead of testing one key.

## Evidence

- `src/farmbench/runner/phase-advance.ts:229-382`; `src/farmbench/runner/phase-controller.ts:26-70`; `src/farmbench/runner/dispatcher.ts:838-850,1322-1347,1566-1604`; `src/farmbench/season/attempt.ts:426-430,458,542-547,594`.
- `lat.md/simulation.md#Sleep and multi-day advance`.
- Runtime: not re-probed.
