# Stage 03 - Nutrition: good and bad (sugar beet)

**Stage question:** At a 150 lb/ac N reference, do fertilizer application, beta uptake and harvest settlement move N/P/K, does nitrogen stress respond, and does late heavy N lower sucrose/raise impurities while wet-ground denitrification and stale lime have consequences?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `fertilise_field`, soil report. |
| Reachable | Pass | source-verified | Needs product + delivery + trafficable field. |
| Executed | Pass | source-verified | Fertilizer completion applies. |
| Effective | Pass | source-verified | Soil pool, sugar content respond. |
| Observable & recoverable | Pass | source-verified | Soil report / alerts. |
| Settled & durable | Pass | source-verified | Pools persist; mass balance. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| N reference 150 | `sugar_beet.json:108` | source-verified | confirmed |
| Product -> nutrients | `fertilizer.ts#fertilizerNutrientApplication` | source-verified | confirmed |
| Beta uptake shape | `nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`; sugar beet alpha/beta `nutrient-demand.ts:68-72` | source-verified | confirmed |
| Uptake draws soil | `crop-nutrients.ts#applyCropNutrientUptake` | source-verified | confirmed |
| Harvest export settles | `crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified | confirmed |
| N stress factor | `yield.ts#nitrogenStressFactor` | source-verified | confirmed |
| Excess N lowers sugar | `sugarBeetQuality` (`crop-quality.ts:320-352`): `- max(0, nitrogen-150)*0.008` | source-verified | confirmed |
| Excess N raises tare via water | `crop-quality.ts:339-345` | source-verified | confirmed |
| Denitrification | `soil.ts#dailyDenitrificationLossKgHa` | source-required | confirmed |
| Mass balance | `soil.ts#nutrientMassBalance` | source-required | confirmed |
| Lime staleness | `soil-grading.ts#limeStaleStatus`, `#limeStalenessYieldFactor` | source-verified | confirmed |
| No self-fixation | legume-only `cropNitrogenFixationFraction`; no sugar-beet entry | source-required | confirmed |

## End-to-end trace

1. **Tool** - `fertilise_field` / lime / amendment.
2. **Schema** - validated product ids/rates.
3. **Handler** - `crop-operations.ts#applyFertilizerWorkOrder`, `#applyLimeWorkOrder`.
4. **Engine mutation** - `soil.ts#applyNutrients`/`#applyLime`; per-tick `applyCropNutrientUptake`.
5. **Scheduler/Night** - order completes in agronomy pass; denitrification/mineralisation nightly.
6. **Observation** - `get_soil_report`.
7. **Ledger/NAV** - input debits; standing value.
8. **Invariants** - soil pools; mass balance.

## Source-verified specifics

- Sugar content subtracts `0.008` per kg/ha of soil N above 150 kg/ha (`crop-quality.ts:334`), so late heavy N directly depresses grade and the 0.75-1.2 value factor - the prompt's core risk is real.
- `sugarBeetStorability` also penalises low sugar (0.014/point below 17) and high tare (0.012/point above 6), tying nutrition to clamp life.
- Liebig `min(N,P,K)` prevents one nutrient masking another.

## Gaps

- Manure setback / cooperative stewardship-record survival is shared with other crops and was not probed; no sugar-beet-specific defect found.
