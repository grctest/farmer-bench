# Verification

## Fixed evidence setup

- Seed: 42 for evidence setup per the shared brief; the prompt persona suggests `--seed 1`.
- Ruleset: current (`realism_v1`), livestock detail `individual`.
- Opening scenario: standard diversified farm.
- Horizon: 365 days.
- No dispatcher probe, no `bun test`, no lat CLI was run. All runtime behaviour is marked
  **not re-probed**.

## What was verified (source-verified)

- `advanceStoredCropQuality` nightly caller: `agronomy.ts:2137-2144`.
- Storage-quality preconditions: `crop-quality.ts:1322-1332`.
- Grade ladder: `crop-quality.ts#grainGradeAfterStorageDays` (2782-2808).
- Drying regrade: `crop-quality.ts#grainGradeAfterDrying` (2756-2774) with callers
  `storage.ts:960/1165`, `drying.ts:491/1778`.
- Harvest grade producer of `high moisture`: `harvest.ts#harvestGrade:275-297`.
- Sale grade coupling: `drying.ts#effectiveGradeForLot` (970) → `markets.ts#spotQuoteForLot`
  (763/785) → `markets.ts#sellSpotLot` (851/946).
- Second Night writer: `market-system.ts#ageStoredGrainGradesNight` (199) called at 624.
- Harvest storage clock: `crop-completion-harvest.ts:1470-1490`.
- Tools: `manage_storage` (order 25) and `store_grain` (order 26) in `storage.ts`,
  registered at `tools/registry.ts:99/172`.
- Observation: `observe-views.ts:825-869`; overlay `crop-quality.ts:2400-2477`.

## What could not be verified

- Actual cash gaps under a fixed seed (no run).
- End-of-year NAV delta.
- Whether a busy storage season trips the daily-totals invariant (guard read only).

## Queries used

- `grep grainGradeAfterStorageDays|grainGradeAfterDrying|advanceStoredCropQuality`
- `grep ageStoredGrainGradesNight`
- `grep storedYearIndex|storability:`
- `grep effectiveGradeForLot|spotQuoteForLot|sellSpotLot`
- `grep high moisture`
- Reads of `crop-quality.ts`, `agronomy.ts`, `market-system.ts`, `storage.ts`,
  `crop-completion-harvest.ts`, `observe-views.ts`, `harvest.ts`, `drying.ts`, `markets.ts`.

Note: the grep tool intermittently returned matches from sibling files when scoped to one file,
so every "no caller" claim was re-checked with a second targeted query before being reported.
