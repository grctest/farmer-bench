# Stage 4 — Grade formation

The agent must be able to read the lot's grade and trace it to a persisted measurement. Test weight is now stored on the lot (a real improvement over v1), but its value is still derived from cumulative quality rather than measured independently, and `harvestGrade` consumes no protein at all.

## What works

- `grainTestWeightBand(cropId, cumulativeQuality)` (`crop-quality.ts:809-828`) anchors to the grain-handling catalog's published test-weight midpoint and applies a bounded quality offset; its result is persisted as `lot.testWeight` at `crop-completion.ts:1114` and its `minTestWeightLbPerBu` is passed to `harvestGrade` at `:1125-1127`.
- `harvestGrade` (`harvest.ts:84-98`) is a real, validated helper with two production callers (`crop-completion.ts:1123`, `crop-zones.ts:878`); it emits `high moisture`, `light test weight`, `US No. 1` and `US No. 2` bands.
- Grade formation order is explicit at `crop-completion.ts:1115-1128`: `phiViolated → crackedDowngrade → maltingGrade → diseaseGrade → quality.grade → harvestGrade(...)`. The malting grade is therefore the primary grade for in-spec barley, with `harvestGrade` only a fallback. [[lat.md/crops#Yield and harvest]]

## What is broken or missing for an AI agent

- The persisted test weight is synthetic with respect to field actions: `base - 2 + quality*6` (`crop-quality.ts:824`) depends only on `stand.cumulativeQuality`, not on a combine sensor, variety or measured sample. v1's "never stored" half is fixed; the "synthetic proxy" half remains (F-02).
- Protein never reaches `harvestGrade` (`harvest.ts:84-89`), so a protein-driven grade exists only through `maltingBarleyQuality`'s separate `grade` field.
- Real per-zone test weights do exist on the realism path (`crop-zones.ts:878`), but that path is gated behind `--ruleset realism_v1` and is not the leaderboard default ([[lat.md/architecture]]).

## How to fix

Source test weight from a persisted sample/variety measurement (the realism zone path already has one) and thread it into the standard harvest path; add protein as an explicit `harvestGrade` input so the grade itself reflects the band.

## Evidence

- `src/farmbench/engine/crop-quality.ts:809-828` (`grainTestWeightBand`), `crop-completion.ts:1114-1128` (lot write + grade precedence), `harvest.ts:84-98` (`harvestGrade`), `crop-zones.ts:878` (realism caller).
- `src/farmbench/engine/state/storage-state.ts:27-48` (`InventoryLotState.testWeight` exists).
- No runtime probe (F-09). [[lat.md/architecture#Rulesets and comparability]]
