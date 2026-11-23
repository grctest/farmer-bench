# Stage 2 — Tick base

## Question

Does `TICKS_PER_CROP_YEAR` equal 1460, and is it the value the engine actually steps by?

## Intended contract (docs)

`lat.md/core-primitives.md#Calendar` names `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` and `#TICKS_PER_CROP_YEAR` as the horizon primitives. `lat.md/glossary.md#Simulation terms` derives a crop year as 365 days × 4 phases. `lat.md/architecture.md#Rulesets and comparability` says shared rulesets make fixed-seed runs comparable, which requires one canonical year length.

## What works

- `src/farmbench/core/calendar.ts:4-8` defines `DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`, and `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY`. The `--seed 1` probe reported all three values and `product_matches_1460: true`.
- The runtime really does produce 1460 phase-ends per year. `bun run farmbench run --seed 1` → `steps: 1460`; `--driver scripted_farm_year` → `ticks: 1460`; the dispatcher-driven year ended at `{yearIndex:1, day:1, phase:'morning', ticks:1460}`. `clockAtTick(1460)` independently reconstructs that coordinate (`probe-orientation.ts`: `clockAtTick_1460`).
- `src/farmbench/engine/clock.ts#advancePhase:100-131` and `#clockAtTick:82-97` agree on the 4-phase day: tick 0 → day 1 morning; tick 4 → day 2 morning; tick 1460 → year 1 day 1 morning.

## What is broken or missing for an AI agent

- **`TICKS_PER_CROP_YEAR` is a published constant with no live caller.** Static search across `src/`, `tests/`, and `scripts/` finds exactly two occurrences: its definition at `calendar.ts:8` and a bare re-export at `src/farmbench/runner/limits.ts:25`. No engine, runner, driver, horizon check, or invariant imports it. The engine advances by `PHASES` and `PHASES_PER_DAY` (`clock.ts:4,86,119`), not by the named year-total.
- **The no-op driver hardcodes the same number.** `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:36-49` uses `const requestedSteps = years * 1460;` (line 46). `bun run farmbench run --seed 1` therefore hits 1460 because of a literal, not because it consumed the published constant. Other year loops use literal 365 (`src/farmbench/runner/scripted.ts:192`, `src/farmbench/runner/lifecycle-drivers.ts:1282`).
- **Consequence:** a change to the calendar (e.g. 360 days or 5 phases/day) would update `TICKS_PER_CROP_YEAR` but silently leave the drivers, horizons, and golden baselines on the old 1460. The comparator contract in `lat.md/design-decisions.md#Comparability contracts` is not machine-enforced through this constant.
- **There is no invariant tying the three together.** `src/farmbench/engine/state/invariants.ts` checks `clock.ticks >= 0` and phase membership (`invariants.ts:781`, `clockAtTick` use at `:14`) but never asserts `TICKS_PER_CROP_YEAR === DAYS_PER_CROP_YEAR * PHASES.length`.

## Fix

1. In `src/farmbench/runner/dispatcher-scripted.ts:46`, import `TICKS_PER_CROP_YEAR` from `../core/calendar.ts` and replace `years * 1460` with `years * TICKS_PER_CROP_YEAR`.
2. Replace the literal 365 day-loops in `scripted.ts:192` and `lifecycle-drivers.ts:1282` with `DAYS_PER_CROP_YEAR`; derive `SEASON_HORIZON_DAYS` in `season/manager.ts:8` from the same constant.
3. Add a compile-time assertion beside `calendar.ts:8` (or in `tests/unit/core`) that `TICKS_PER_CROP_YEAR === DAYS_PER_CROP_YEAR * PHASES length`, and publish `ticksPerCropYear` in the observation clock view (Stage 1 fix).

## Evidence citations

`--seed 1` probe fields `constants.DAYS_PER_CROP_YEAR`, `constants.PHASES_PER_DAY`, `constants.TICKS_PER_CROP_YEAR`, `constants.product_matches_1460`, `constants.clockAtTick_1460`; CLI probes `steps:1460` (no-op) and `ticks:1460` (scripted). Static live-caller search: only `calendar.ts:8` and `runner/limits.ts:25` for the symbol; literal at `runner/dispatcher-scripted.ts:46`. Docs: `lat.md/core-primitives.md#Calendar`, `lat.md/glossary.md#Simulation terms`, `lat.md/design-decisions.md#Comparability contracts`.
