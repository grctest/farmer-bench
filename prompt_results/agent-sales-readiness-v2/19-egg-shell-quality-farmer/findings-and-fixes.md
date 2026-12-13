# Findings and fixes - egg shell quality

Severity: **High** = wrong money or blocked loop; **Medium** = double discount or mispriced premium; **Low** = dead constant/reporting. Evidence is source-level with live-caller chains; no runtime probe was run (rerun rules).

## F-19-01 - Medium - Egg grade is discounted twice through two disagreeing tables

**Evidence.** `src/farmbench/tools/livestock/registry-livestock-sales.ts:245-250` maps `B`->0.6, `C`->0.5. The same lot grade enters `productGrade` (`:663-686`) and is priced by the canonical `GRADE_DISCOUNTS` (`B` 0.1, `C` 0.28) inside `settledLotPriceCents`. Both stages multiply in `baseRevenueCents` (`:1238-1257`). The canonical `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` has no egg caller.

**Impact.** A B-grade egg lot pays 0.54 of base instead of 0.9 or 0.6; C pays 0.36 instead of 0.72 or 0.5. The "one table every grade reads" invariant in `grade-discounts.ts` is broken for eggs.

**Fix.** Keep one egg-grade haircut. Either drop the `B`/`C` rows from `eggLotShellMultiplier` (flock shell quality already prices shells) or null the egg grade in the `productGrade` read (as milk does), then route the survivor through `gradeMultiplier`.

## F-19-02 - Medium - Housing premium is resolved from the first egg lot's herd only

**Evidence.** `registry-livestock-sales.ts:732-750` sets `eggSourceHerd` from the first lot with an `origin.herdId` (or `welfareHerds[0]`), and `eggHousingPremiumMultiplier` (`:310-324`) returns 1.12 or 1.0 for that single herd. The sale can consume multiple lots (`:1313-1341`).

**Impact.** A mixed shipment of range and confined eggs pays the range premium if the first lot is range; the premium is not worst-case like the grade.

**Fix.** Resolve the housing kind over every contributing lot's origin herd and apply the minimum premium.

## F-19-03 - Low - `RANGE_EGG_PREMIUM_PCT` has no production caller

**Evidence.** `src/farmbench/engine/grazing.ts:122` defines it; the only read is `runHousingPairFixture` (`grazing.ts:1010`), used solely by `tests/unit/engine/housing-grazing.test.ts:313,366`. The live premium is `eggPremiumMultiplierFor('freerange')` through `eggHousingPremiumMultiplier` (`registry-livestock-sales.ts:310-324`, `1242`).

**Impact.** The premium is paid, but the constant is a duplicate derivation that can drift from the matrix while the fixture still passes.

**Fix.** Delete the constant; call `eggPremiumMultiplierFor('freerange')` in the fixture.

## F-19-04 - Low - No egg sale-term preview in observation

**Evidence.** Batch `shellQualityPct` and lot grade are observable (`observe-views.ts:3438`, saleable lots 860-951), but the shell/housing/welfare multipliers are only computed in the sale handler (`registry-livestock-sales.ts:1238-1242`) and echoed afterwards (`:1590`).

**Impact.** The agent cannot project an egg check or compare outlets before selling.

**Fix.** Publish an `expectedEggMultipliers` block on the egg sale opportunity.

## F-19-05 - Low - Shell quality compounds across output and price without documentation

**Evidence.** `src/farmbench/engine/poultry.ts#layerLayMultiplier:642-655` scales egg accrual by `shellQualityPct/100`, and `eggShellQualityMultiplier` scales price by the same shell basis (`registry-livestock-sales.ts:253-300`).

**Impact.** A 10-point shell decline cuts both egg count and unit price (~19% combined), which may be intended but is not stated in `lat.md/livestock.md`.

**Fix.** Document the compounding, or apply shell quality at only one stage.
