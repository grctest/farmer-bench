# Stage 3 – Nutrition: good and bad

**Stage question:** Does the engine move N/P/K for sorghum with the 100 lb/ac reference, a flatter uptake curve, real nitrogen stress, correct 56 lb/bu grain export, and denitrification/leaching losses?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – fertilizer and lime tools exposed | source-verified |
| Reachable | Pass – inputs purchasable and applicable | source-verified |
| Executed | Pass – `applyCropNutrientUptake` mutates soil | source-verified |
| Effective | Pass – uptake, stress and harvest debit are real | source-verified |
| Observable & recoverable | Pass – sufficiency/soil test readouts | source-verified |
| Settled & durable | Pass – `settleCropNutrientsAtHarvest` posts once | source-verified |
| Repeatable & economical | Pass – pool reconciles; economics stage 13 | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Sorghum uptake shapes (flatter) | `nutrient-demand.ts:39,88` (`SORGHUM_UPTAKE_SHAPES`) | SV | used |
| Sorghum N baseline 145 kg/ha, target 120 bu | `nutrient-demand.ts:197` | SV | present |
| Catalog N reference 100 lb/ac surfaced | `nutrient-recommendations.ts:77-85` (`SMALL_GRAIN_N_CROPS` includes sorghum) | SV | advisory-but-explicit |
| Nitrogen stress factor | `yield.ts:nitrogenStressFactor`; single writer at `crop-nutrients.ts:235-260` | SV | live |
| Harvest removal at 56 lb/bu | `nutrient-demand.ts:480` (`cropNutrientRemovalKgHa`) | SV | uses crop harvest units |
| Harvest settlement | `crop-nutrients.ts:331`; called `crop-completion-harvest.ts:609` | SV | live |
| Denitrification / mass balance | `dailyDenitrificationLossKgHa`, `nutrientMassBalance` (soil modules) | SV | present |

## Trace

`buy_fertilizer`/`apply_fertilizer` → `fertilizerNutrientApplication` → soil pools → daily `applyCropNutrientUptake` (`crop-nutrients.ts`) computes `potential` from `nutrientDemandForGddInterval` over `cumulativeBetaUptake`, subtracts N fixation (0 for sorghum), clamps to pool → `nitrogenStressFactor` supply channel → stand quality → harvest `settleCropNutrientsAtHarvest` debits exported N/P/K bounded by soil → `postLedgerEntry` for the expense.

## Source-verified specifics

- Over-application is disclosed rather than silently wasted: the N advice is keyed to the catalog 100 lb/ac while biological demand is 145 kg N/ha (`nutrient-recommendations.ts:77-83`).
- Sorghum's uptake is broader/flatter (higher beta) than corn's, matching the drought-tolerant response (`nutrient-demand.ts:34-42`).

## Gaps

- The 100 lb/ac recommendation is advisory; I did not prove an agent order at the reference fully meets biological sufficiency on every soil. No sorghum-specific defect found.
