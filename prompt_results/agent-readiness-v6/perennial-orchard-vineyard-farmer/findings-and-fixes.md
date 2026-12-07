# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## F17-A (High) — Bearing age exceeds the 365-day scored horizon for four of five crops

- **Evidence class:** source-verified (source arithmetic proves the impossibility)
- **File/symbol:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (lines 85-171), `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (lines 863-870)
- **Why:** `bearingAgeYears` is apple 4, grape 3, peach 3, cherry 5 (strawberry 1).
  `harvestBlock` computes `age = clock.yearIndex - block.establishedYearIndex + 1`
  and returns `NOT_BEARING` while `age < bearingAgeYears`. Over a 365-day horizon
  only `yearIndex === 0` is played, so a block established that year always has
  age 1. Apple, grape, peach and cherry can never produce a fruit lot, and
  therefore never reach `sell_perennial_fruit`, in the audited season. The only
  in-window harvest is strawberry. This is a deliberate long-payback design, but it
  leaves the advertised orchard/vineyard persona without a harvestable output for
  the four named crops in-year.
- **Exact fix:** Do not change the horizon. Make the in-year dead end fully explicit
  at commitment: in `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
  (`establish_perennial_block` dry-run/result), return `firstHarvestYearIndex:
  clock.yearIndex + profile.bearingAgeYears - 1` and a `withinHorizon: false`
  flag for any block whose first bearing year exceeds the scored year, and in
  `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` raise severity to
  `high` (not `medium`) when `yearsToBearing > 0 && withinHorizon === false`.
  Keep the strawberry profile as the documented in-window alternative.
- **Positive regression:** establish an apple block in year 0; the establishment
  result and `get_perennial_status` both report `firstHarvestYearIndex: 3`,
  `withinHorizon: false`, and a High payback alert.
- **Negative regression:** establish a strawberry block in year 0; the result
  reports `withinHorizon: true`, no High payback alert, and `harvest_perennial_block`
  succeeds in the same year.

## Resolved / not reproducible

- **F17-02 (advisory yield history):** `record_block_yield` now validates a finite
  `yieldScore` in [0,1] and marks caller observations `advisory`, excluded from the
  biennial mean (`recordBlockYield`, lines 560+). Confirmed in source.
