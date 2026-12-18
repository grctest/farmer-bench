# Stage 3 — Nutrition: good and bad (stem/bunch basis)

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P.

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | fertilizer/lime work orders, `get_nutrient_status`, `get_nitrogen_balance` |
| Reachable | pass | product must be in inventory; cash/capacity gates apply |
| Executed | pass | uptake applied at planting/fertilizer completion; removal debited at cut |
| Effective | pass | N/P/K soil state and stand nutrient uptake change |
| Observable/recoverable | pass | status publishes nutrient stress, denitrification, stale lime |
| Settled/durable | pass | nutrient mass balance survives ticks/year |
| Repeatable/economical | pass (static) | per-cut export uses the 95 lb/ac N reference, not 50 lb/ac oilseed default |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Uptake shape distinct from oilseed | `nutrient-demand.ts#CROP_UPTAKE_BETA` `sunflower_flowers` N/P/K alpha/beta (3/3, 3.8/2.4, 2.8/3.4); `cut_flowers` separate | source-verified |
| Baseline N/P/K = 95/45/75 lb/ac at 5,400 bunch/ac | `nutrient-demand.ts#CROP_UPTAKE_BASELINES.sunflower_flowers` | source-verified |
| Per-bunch removal (not 2,200 lb/bu basis) | `nutrient-demand.ts#NUTRIENT_REMOVALS.sunflower_flowers`: N 95/5,400, P 45/5,400, K 75/5,400 lb per bunch | source-verified |
| Bunch↔pound conversion uses 1.2 lb/bunch | `nutrient-demand.ts#convertCropYieldUnit` → `flower-contract.ts#flowerBunchesToPounds` (1.2 lb) | source-verified |
| Uptake applied to stand/soil | `crop-nutrients.ts#applyCropNutrientUptake`; `nutrient-demand.ts#cumulativeBetaUptake` | source-verified |
| Removal debited at cut | `crop-completion.ts#applyFlowerHarvestCompletion` → `settleCropNutrientsAtHarvest({ harvestedYieldPerAcre: harvestedPounds, yieldUnit: 'lb' })` → `cropNutrientRemovalKgHa` | source-verified |
| Bad practice priced | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` (consumed by `observe-views.ts` and the nutrient mass-balance path); stale-lime via `soil-grading.ts#soilGradingQualityFactor` | source-verified |
| Over-application priced | `crop-completion.ts#excessNitrogenHarvestOverlay` (dry-bean-specific; flower N is bounded by removal/uptake math) | source-verified |

## Complete trace

- **Public tool/action + schema:** `start_work_order operation=fertilize` (`registry-work-orders.ts#createFertilizerWorkOrder` requires `product_id`, `rate_lb_ac`); `manage_soil action=lime` path; `get_nutrient_rate_advice`, `get_nutrient_status`.
- **Registration & availability:** fertilizer/lime tools registered once; inventory/cash/certification gates apply; top-dress cutoff checked (`nutrient-timing.ts#isTopDressPastCutoff`).
- **Handler:** `applyFertilizerWorkOrder`/`applyLimeWorkOrder` (`crop-operations.ts`) write soil nutrient pools and amendment stamps.
- **Engine mutation:** `applyCropNutrientUptake` accrues `soilNutrientUptakeKgHa`; `advanceCropStandTick` folds nutrient quality into `cumulativeQuality`; `settleCropNutrientsAtHarvest` debits exported N/P/K and returns the remainder to organic pools.
- **Scheduler/Night caller:** Night pass closes nutrient quality; denitrification applied on wet days.
- **Persisted state & invariants:** soil N/P/K, `productExpiryDay`, lime stamp; `nutrientMassBalance` invariant.
- **Observation/alert:** `get_nutrient_status`, `get_nitrogen_balance`, `get_field_status.waterStressKy`, stale-lime/expiry alerts.
- **Ledger/NAV settlement:** fertilizer/lime purchases post cash/inventory; no phantom revenue.
- **Exact source symbols:** `nutrient-demand.ts#NUTRIENT_REMOVALS`, `#CROP_UPTAKE_BASELINES`, `#convertCropYieldUnit`; `crop-completion.ts#applyFlowerHarvestCompletion`.

## Findings

None at this stage. No 50 lb/ac oilseed default replaces the recommendation; no 2,200 lb/bu test-weight basis enters the cut. (The 0.86 stand-fraction gap reported previously is resolved — see "Resolved since prior audit" in `findings-and-fixes.md`.)

**Stage verdict: fully functional.**
