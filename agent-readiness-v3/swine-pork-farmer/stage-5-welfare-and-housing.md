# Stage 5 — Welfare and housing

## Intended behavior

Welfare scores should drive sale premiums; free-range vs confinement bands, space, heat stress and parasite load should change herd health; dead stock must be disposed of before compounding penalties; and pig manure should be generated at the right per-head rate. `lat.md/livestock-systems#Welfare and husbandry` cites `welfareBand`, `welfarePremiumMultiplier`, `farmMeetsWelfareStandard`, `disposalCompoundCharge`, `arrivalStandstill`; `lat.md/community-welfare#Housing and pasture` cites `HOUSING_GUIDE_MATRIX`, `checkHousingCapacity`, `stockingDensityAuHa`; `lat.md/environmental-systems#Manure storage and valorization` and `#Waste handling` cover manure and dead stock.

## What works now

- **Welfare premium reaches cash.** `send_to_processing` applies `welfarePremiumMultiplier(welfare.score)` to the payout (`src/farmbench/tools/registry/markets.ts:1530-1535`); a seed-1 probe showed `welfareScore` and `welfareMultiplier` in the sale result. `herdWelfare` (`src/farmbench/engine/livestock-welfare.ts`) produces real scores from density, housing, bedding and health.
- **Swine manure is correctly calibrated (SP-6 FIXED).** `calibratedSpecies` maps `swine → 'swine_finish'` (`src/farmbench/engine/manure-storage.ts:170-173`) and `dailyManureKg` sums `manureForDays(..., head, 1)` (`:217-221`) using `SPECIES_LIFECYCLE_BASELINES.swine_finish.manureKgPerHeadPerDay = 1.5` (`src/farmbench/engine/calibrated-livestock.ts:44-48`). A seed-1 probe showed 40 pigs generating ~87 kg at day 3 and climbing with head. The v1/v2 "25 kg/head beef-cow rate" defect is gone.
- **Dead-stock disposal and standstill are live.** `disposalCompoundCharge`, `DISPOSAL_COMPOUND_CAP_CENTS` and `DISPOSAL_COMPOUND_PATHOGEN` are wired into the nightly pass (`src/farmbench/engine/livestock-husbandry.ts`), and `arrivalStandstill` blocks quick resale. `herdQuarantined` gates processing (`markets.ts:1398-1407`).
- **Housing capacity gates purchase.** `buy_livestock` enforces headroom through `HERD_HOUSING_CAPS` (`src/farmbench/engine/livestock-constants.ts:13` for swine = 100).

## What is broken or missing now

- **SP-9 (Medium, PARTIAL): the housing guide matrix is disconnected from welfare.** `HOUSING_GUIDE_MATRIX` is defined at `src/farmbench/engine/housing.ts:113` and read only by `getHousingGuide` (`:200`). `herdWelfare` hard-codes the range/confinement scores (`ranging ? 20 : 12`, `src/farmbench/engine/livestock-welfare.ts:86-100`) and gives swine full bedding/SCC points regardless of the matrix's species-specific bands. Space density uses `HERD_HOUSING_CAPS` rather than actual pens or square metres per head, so a pig farmer cannot manage space/heat stress as a fine-grained lever.
- **Heat stress is a generic temperature factor, not a pig-specific welfare term.** `heatIntakeFactor(tMaxC)` (`src/farmbench/engine/livestock-ration.ts:723`) is applied to intake in `herdDiscipline` (`livestock-husbandry.ts:332`) but heat stress does not feed `welfareIndex`/`herdWelfare` directly.
- **Parasite load is a separate husbandry seam.** FEC-directed drench works through `manage_herd_work` (`src/farmbench/engine/herd-work.ts`), but the result is not folded into the herd's welfare premium used at sale.

## Exact fixes

1. In `src/farmbench/engine/livestock-welfare.ts#herdWelfare`, read `HOUSING_GUIDE_MATRIX` (`src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX`) for the herd's species/housing pair in place of the hard-coded `20/12`, and add space/heat/parasite terms from `overstockingConditionPenalty`, `heatIntakeFactor` and `parasiteLoad`.
2. Enforce species→housing compatibility at buy time in `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` using the same matrix.
3. Expose per-head pen space as an optional herd seam consumed by both `herdWelfare` and `welfarePremiumMultiplier` so space management changes realized cash.
