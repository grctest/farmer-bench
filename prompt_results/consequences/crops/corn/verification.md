# Verification — corn

## Evidence identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary). Runtime behavior **not re-probed**: no tests, lint, typecheck, `lat check`, full check chain, dispatcher probe or live provider was run. No operator authorization for a probe was exercised.

## Source-derived checks

1. Catalog identity [committed-artifact]: `src/farmbench/catalog/data/crops/corn.json` → GDD 10/30/1425, plant Apr 15–Jun 5 (opt Apr 25–May 20), harvest Sep 20–Nov 10, 220 bu/ac, 460¢/bu, 33,500 seeds/ac, 0.955 stand, flags `row_crop,stubble_crop,storage_sensitive`; grain handling 56 lb/bu, safe 13–15%, severe 22% (`src/farmbench/catalog/data/grain-handling.json`).
2. Water-stress curve [source-verified]: `WATER_STRESS_KY.corn = {overall:1.3, V6_V12:0.4, VT_R1:1.5, R2_R5:0.8}` (`src/farmbench/engine/yield.ts:200`), consumed by `etDeficitYieldFactor` via `kyForCropStage`/`waterStressStageFor`.
3. Planting [source-verified]: `outsideCatalogWindowWarning` is non-blocking (`src/farmbench/tools/work-order-planning.ts:267`); `plantingFrostStandFails` is seeded on `planting.frost` (356); final-date voiding comes from `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR`.
4. Harvest horizon [source-verified]: `requiredHarvestHorizonDays` returns 365 default for corn (`src/farmbench/engine/run-config.ts:101-109`; only `winter_wheat` is 730).
5. Persistence [source-verified]: no rollover code clears `cropStand`; an existing stand blocks replanting (`src/farmbench/tools/registry-work-order-planting.ts:793`).
6. Carry-over markers [source-verified]: `UNHARVESTED_HISTORY_MARKERS` covers only pumpkin/dry bean (`src/farmbench/engine/field-history.ts:689`), penalty 0.06/marker, floor 0.82 (733-736).
7. Storage and sale [source-verified]: Night callers exist for `advanceWetHoldingClocks`/`applyCoStoredRiskIndexesNight`/`grainNightShrinkLoss` (`src/farmbench/engine/market-system.ts:528,755,665`) and `advanceStoredCropQuality` (`src/farmbench/engine/agronomy.ts:2196`); `settledLotPriceCents` consumes persisted lot truth (`src/farmbench/engine/market-sale-paths.ts:476`).
8. Alias [source-verified]: `corn_early` → `corn` for grain handling and Ky (`drying.ts:421`, `yield.ts:230`); its own ceiling/price are catalog values.

## Replay and year-boundary assertions (to run when authorized)

- Day 365 snapshot diff: no reset of stand stage/GDD, compaction, `weedSeedbank`, `infectionPressure`, lot moisture/grade, ledger or NAV.
- 730-day corn season: second harvest completes once and posts once.
- Duplicate completion: replaying a harvest/drying order id must not mint a second lot or second ledger entry.

## Explicit non-re-probed statements

- No claim in these documents asserts that a dispatcher path succeeded at runtime.
- Economic numbers are catalog ceilings/prices, not realized run results.
- The 730-day and seed 2/3 variants were not executed.
