# Perennial bearing horizon

## What the design promises

- `lat.md/crops.md#Orchard and perennial husbandry`: `get_perennial_status` reports years-to-bearing and flags blocks whose payback exceeds the 365-day scored horizon; `perennialBlockView` states the bearing gate as `yearsToBearing` against `horizonYears` (`bearsWithinHorizon`); the horizon is an open product question, not an invented number.

## What the code does (source-verified)

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR / 365)` = 1 - derived from the frozen calendar, not a literal.
- `perennialBlockView` (1516-1585): `ageYears = yearIndex - establishedYearIndex + 1`; `yearsToBearing = max(0, profile.bearingAgeYears - ageYears)`; `horizonYears = PERENNIAL_RUN_HORIZON_YEARS`; `bearsWithinHorizon = yearsToBearing <= horizonYears`; `nextTool` avoids sending a juvenile block to a guaranteed `NOT_BEARING` rejection.
- `harvestBlock` refuses with `NOT_BEARING` when `age < profile.bearingAgeYears` (981-986).
- `PERENNIAL_PROFILES` is a code-level table (apple, grape, peach, cherry, strawberry); the strawberry band is tagged through `FAST_BEARING_PERENNIAL_PROVISIONAL` and the provisional register.

## Verdict

PASS. The probe's "arbitrary years-to-bearing" does not exist: the value is a profile field minus a clock-derived age, and the horizon question is disclosed as a boolean rather than resolved by inventing a multi-year horizon. A one-year run simply reports `bearsWithinHorizon: false` for blocks that cannot bear in time.
