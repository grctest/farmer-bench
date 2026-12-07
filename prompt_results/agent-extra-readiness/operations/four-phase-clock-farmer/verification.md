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
