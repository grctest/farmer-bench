# Verification: four-phase clock

## What verified

- `TICKS_PER_CROP_YEAR = 1460` is `365 × 4` (`src/farmbench/core/calendar.ts:30`).
- `advancePhase` increments exactly one tick per phase, including the year rollover
  (`src/farmbench/engine/clock.ts:118-130`).
- `clockAtTick` inverts tick → year/day/phase (`clock.ts:82-97`).
- `CANONICAL_SYSTEM_ORDER` is enforced by `validateSystemOrder` on every `runTick`
  (`src/farmbench/engine/tick.ts:97,144-163`) and matched by `standardSystemNames`
  (`src/farmbench/engine/systems.ts:142-160`).
- Evening→morning commits both the night and morning ticks (`phase-advance.ts:244-252`).
- Sleep advances through the same cascade per phase (`phase-advance.ts:327-333`).
- Observation exposes `yearIndex/day/phase/tick/date` (`observe.ts:3206-3211`).

## What did not verify

- No runtime 365-day trace was executed ("not re-probed"); no dispatcher probe is authorized.
- Profitability/economic outcome is out of scope for this lens.

## Search queries used

- `grep TICKS_PER_CROP_YEAR` over `src/farmbench` (24 hits).
- `grep PHASE_WINDOWS` over `src/farmbench` (17 hits).
- `grep CANONICAL_SYSTEM_ORDER` over `src/farmbench` (7 hits).
- Reads of `calendar.ts`, `clock.ts`, `tick.ts`, `systems.ts`, `facade.ts`, `dispatcher.ts`,
  `phase-controller.ts`, `phase-advance.ts`, `observe.ts`.

## Evidence summary

| Claim | Class |
|---|---|
| 1460 tick base | source-verified (arithmetic) |
| One tick per phase commit | source-verified |
| Canonical order enforced | source-verified |
| Sleep commits each phase | source-verified |
| Two-year identical trace | not verified (needs authorized probe) |

## Fixed setup

Seed 42, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

Re-derived all three findings and the stage claims from the current tree; runtime remains
**not re-probed**.

- F01-1 re-verified: `dispatcher.ts:1097` still suggests `advance_one_day`, the Night gate
  (`:1153-1173`) exempts only `end_phase`/`end_day`, and `advance_one_day` is `M/A/E`
  (`tools/registry/labor.ts:840-845`).
- F01-2 re-verified: bankruptcy early-returns from `endPhase` (`facade.ts:340-342`), the
  `end_day` cascade breaks on bankruptcy (`dispatcher.ts:1389-1399`), and sleep checks it before
  stepping (`phase-advance.ts:317-326`).
- F01-3 re-verified: `clockAtTick` mixes `PHASES_PER_DAY` with `PHASES.length`
  (`clock.ts:86-87`); `advancePhase` walks `PHASES` (`:113-130`).
- New: the horizon guard exempts any `wake_in_days` argument (`dispatcher.ts:1306`), and
  `clampSleepToHorizon` floors a clamped sleep at one day (`:836-838`) which
  `advanceSleepDays` treats as a full day (`phase-advance.ts:317-339`) - so an `end_phase` with
  `wake_in_days` can step past the attempt horizon (NEW-01).

Grep/read queries used this pass: `PHASE_WINDOWS|PHASES_PER_DAY|clockAtTick|advancePhase`,
`CANONICAL_SYSTEM_ORDER|validateSystemOrder`, `horizonEndAbsoluteDay`, `advance_one_day|end_day|end_phase`,
`clampSleepToHorizon|parseSleepRequest|advanceSleepDays`; reads of `clock.ts`, `calendar.ts`,
`tick.ts`, `facade.ts`, `dispatcher.ts`, `phase-controller.ts`, `phase-advance.ts`,
`tools/registry/clock.ts`, `tools/registry/labor.ts`.

Evidence-class summary: every claim above is **source-verified** with file:line; none is
runtime-probed, committed-artifact or historical. Counts: 3 confirmed / 0 corrected /
0 invalidated / 1 new.
