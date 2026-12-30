# Stage 03 — Nutrition: good and bad

**Verdict: Functional (source-side)**; one unit-drift finding (F-09).

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Catalog `nitrogen_reference_lb_ac: 150`; beta uptake shapes for N/P/K exist for sugar beet (`N 2.5/3.5`, `P 3.2/2.8`, `K 3/2.8`); target yield 30 t/ac with 311/135/454 kg/ha uptake | `catalog/data/crops/sugar_beet.json`, `engine/nutrient-demand.ts:68,245,368` | source-verified |
| Reachable | `fertilise_field` accepts rate/form; `buy_inputs`/`inputs` supplies fertilizer; `get_field_status` publishes `nutrientUptakeKgHa` and `nutrientStatus` | `tools/registry/field-work.ts`, `tools/registry/observability.ts` | source-verified |
| Executed | `fertilizerNutrientApplication` converts product+rate; `applyCropNutrientUptake` draws N/P/K during growth with a Liebig min, burn factors and `nitrogenStressFactor`; `settleCropNutrientsAtHarvest` exports net removal capped by the soil pool and returns residues | `engine/fertilizer.ts:50`, `engine/crop-nutrients.ts:189,255-260,328`, `engine/agronomy.ts:1465`, `engine/crop-completion-harvest.ts:908` | source-verified |
| Effective | Excess soil N depresses sucrose: `sugarBeetQuality` uses `Math.max(0, soilNitrogenKgHa - 150) * 0.008`; late N also lifts tare via soil water. `cumulativeBetaUptake`/`betaUptakePeak` drive the uptake curve. Denitrification/leaching and pool reconciliation are live in the tick | `engine/crop-quality.ts:356-360`, `engine/nutrient-demand.ts:613,679`, `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified |
| Effective | pH correction: `phQualityFactor` feeds `nutrientQuality` and stale-lime drags quality; lime is a `fertilise_field`/soil amendment path | `engine/soil.ts:754`, `engine/agronomy.ts:2052`, `engine/soil-grading.ts#limeStaleStatus` | source-verified |
| Observable | `get_field_status` publishes `soilN`, `nutrientUptakeKgHa`, `etDeficitFactor`, `waterStressKy`; `get_nutrient_status` / `get_fertilizer_plan` exist (not sugar-beet-gated). `nitrogenStressFactor` itself is not separately surfaced for sugar beet (see stage 7) | `tools/registry/observability.ts`, `engine/observe-views.ts:6066` | source-verified |
| Settled | Harvest nutrient export reconciles the soil pool; `assertStateInvariants` validates soil numeric bounds | `engine/crop-completion-harvest.ts:908`, `engine/state/invariants*.ts` | source-verified |

## Trace notes

- The reference 150 lb/ac is published in the catalog; the extra-N sucrose penalty compares `soilNitrogenKgHa` (kg/ha) against a literal `150`, i.e. ~134 lb/ac rather than the catalog's 150 lb/ac (~168 kg/ha). This is a 12% under-penalty (F-09).
- "Manure-backed plan + stewardship records" is a livestock/compost seam shared with all crops; sugar beet does not require livestock. `compost`/`lime` amendments are the crop-relevant stewardship path; no sugar-beet-specific manure setback gate exists.

## Relevant findings

- F-09 (Low): excess-N sucrose threshold compares kg/ha soil N with the lb/ac catalog reference.
