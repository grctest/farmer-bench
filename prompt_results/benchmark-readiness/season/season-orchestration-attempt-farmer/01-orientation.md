# 1. Orientation

## Contract
`SEASON_HORIZON_DAYS` is fixed at 365, `planSeasonAttempts` validates a run count in 1..101, and `resolveSeasonRunCount` defaults to `PILOT_OFFICIAL_N` (5) while warning below N (`lat.md/season-workflows.md#Planning`, `lat.md/scoring.md#Season orchestration`).

## Evidence
- Code: `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` (= `DAYS_PER_CROP_YEAR`), `#resolveSeasonRunCount` returns `warning` when `runCount < PILOT_OFFICIAL_N`, `#planSeasonAttempts` rejects non-integers and counts outside 1..101.
- Probe: `plan.order: ["audit-season:alpha:s1:1","audit-season:beta:s1:1"]` (deterministic model→seed→run order).
- `validateSeedSet`/`validateModelKeys` reject blank and duplicate entries; `assertCommonSeasonSeedSet` compares ordered arrays.

## What works
- Horizon, run-count bounds and duplicate/blank rejection are enforced.
- Default run count is 5 (publishable) and a sub-N run writes an operator warning.

## Gaps
- `assertCommonSeasonSeedSet` has no live call in `src/farmbench` (only the barrel `public/ops-season.ts` and tests reference it). The "a reorder counts as a reseed" guarantee is not enforced on any season path.
- `resolveRunCount` warning is written to stderr but never changes exit code or blocks a season; the doc explicitly says it should still run, so this is informational.

## Fix
- Call `assertCommonSeasonSeedSet` in `src/farmbench/season/cli.ts`/`orchestrateSeason` when resuming a committed season with a new seed list, or remove it from the published barrel and docs.

