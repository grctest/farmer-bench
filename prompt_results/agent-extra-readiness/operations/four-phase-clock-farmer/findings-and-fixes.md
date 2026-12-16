# Findings and fixes — four-phase clock

Verdict **READY-WITH-GAPS**: the 1460-tick clock, canonical order, single phase commit and the
phase-by-phase sleep cascade are live and correct. The gaps are advisory metadata and one
horizon-edge clamp, not clock arithmetic.

## F1 [Low] `MAX_ROUNDS_PER_DAY` is published but never enforced

- **Where:** `src/farmbench/engine/clock.ts#MAX_ROUNDS_PER_DAY` (clock.ts:54). Its only callers are the public re-exports (`public/engine-core.ts:27`, `public/engine.ts:615`) and tests (`tests/unit/engine/clock.test.ts:93`); the live budget in `src/farmbench/runner/dispatcher.ts:190` is per-phase `PHASE_WINDOWS[phase].maxRounds`.
- **Why:** a documented daily total with no runtime reader is advisory; an agent that spends 10 rounds in three phases plus 10 reflection rounds is bounded only phase by phase.
- **Fix:** enforce the daily total in the dispatcher's round accounting, or rename to a derived-documentation constant and say so in `lat.md/simulation.md#Phase clock`.
- **Evidence:** source-verified (grep of all callers).

## F2 [Low] `PHASE_WINDOWS` hour fields are labels, not gates

- **Where:** `src/farmbench/engine/clock.ts#PHASE_WINDOWS` `startHour`/`endHour`. Only `run-manifest.ts:68` reads `startHour` (as a timestamp hour); no code maps hours to ticks.
- **Why:** the documented 06:00–12:00 windows suggest wall-clock enforcement, but phases advance purely ordinally in `advancePhase`.
- **Fix:** either validate the hour window in `advancePhase`, or rename the fields and note they are display metadata.
- **Evidence:** source-verified.

## F3 [Low] Sleep can advance one day past the declared horizon

- **Where:** `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` returns `{ ...request, wakeInDays: Math.max(1, remaining) }`.
- **Why:** at `remaining <= 0` the clamp still yields a one-day sleep, so `advanceSleepDays` simulates a full extra day beyond the attempt horizon instead of stopping.
- **Fix:** return a zero-day outcome or a horizon refusal when `remaining <= 0`.
- **Evidence:** source-verified (function body) + committed-artifact (`lat.md/simulation.md#Sleep and multi-day advance` says the path is bounded and clamped).

## F4 [Info] No explicit 1460-record evidence summary

- **Where:** validity horizon derivation in `src/farmbench/validity/gates.ts` (V5) and the run store.
- **Why:** the 1460 count is derived correctly, but no artifact counts the committed phase records of an attempt.
- **Fix:** assert `committed phase records === TICKS_PER_CROP_YEAR` while collecting attempt evidence.
- **Evidence:** source-verified + committed-artifact.

## Verified working

- **source-verified** `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY` is the only source of 1460 (calendar.ts:14).
- **source-verified** `runTick` advances the clock once and enforces canonical order and the exact expected system set (tick.ts:104-148, 180-215).
- **source-verified** multi-day sleep drives the normal phase cascade, committing each phase (phase-advance.ts:287-370).
- **source-verified** observation publishes `yearIndex`, `day`, `phase`, `tick` and `date` (observe.ts:4327-4334).
