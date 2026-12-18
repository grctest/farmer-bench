# Stage 3 - Nutrition: good and bad

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/crops.md#Nutrients and fertilizer` and `lat.md/nutrient-herd-detail.md#Uptake shapes`
make uptake stage-shaped, legume-aware and pool-capped; `lat.md/crop-operations.md#Nutrient
uptake and settlement` prices harvest export.

## Trace

| Seam | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Reference N / credit | Catalog 30 lb/ac reference, 40 lb/ac credit; band 30-50 midpoint 40 embedded in corn MRTN 148 | `soybean.json`; `src/farmbench/engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_BAND`, `#SOYBEAN_NITROGEN_CREDIT_LB_AC`, `#rotationNitrogenCredits`, `#cornNitrogenRecommendation` | source-verified |
| No routine N advice | Returns `routineNitrogenRateLbNPerAcre: null`, exposed by a read tool | `#soybeanNitrogenGuidance`; `src/farmbench/tools/registry/observe.ts` |
| Product -> N/P/K | Validated at the order boundary | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`; `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` |
| Applied to soil | Single nutrient flux writer | `src/farmbench/engine/soil.ts#applyNutrients`, `#applyNutrientFlux` |
| Uptake shape | Beta curves per crop/nutrient, distributed over elapsed GDD | `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`, `#nutrientDemandForGddInterval` (`cumulativeBetaUptake`), `#betaUptakePeak` |
| Baseline | Soybean 252 kg N/ha at 60 bu/ac, 0.6 fixation, P2O5 60, K2O 168 | `#cropUptakeBaseline` |
| Fixation | Reduced by high soil N (suppression above 60 kg/ha) | `#cropNitrogenFixationFraction` |
| Per-tick draw | Liebig min sufficiency, burn factors, fruit set; soil debit capped at pool | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/yield.ts#nitrogenStressFactor` |
| Harvest export | Removal profile (0.5 lb N, 0.8 P2O5, 1.3 K2O per bu) net of in-season uptake, capped by pool, residues returned | `#settleCropNutrientsAtHarvest` |
| Denitrification | Daily loss on saturated soil; read in status too | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` |
| Legume credit at harvest | 40 lb/ac added to soil after export; consecutive soybean gets none | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |

## Evidence matrix

| Gate | Result |
|---|---|
| 30 lb reference and 40 lb credit live | Yes - reference prices catalog seed/N indicators and readouts; credit is in the MRTN band and the harvest bank |
| Credit agronomically gated | Yes at the harvest bank (soybean only, no consecutive stack). The advisory `rotationNitrogenCredits` also names soybean as residue credit for the next corn plan |
| N/P/K really move | Yes - `applyCropNutrientUptake` debits the soil pools and records stand uptake; harvest settles export |
| `nitrogenStressFactor` falls when sufficiency is low | Yes - single writer for the N sufficiency channel |
| Export debits the soil pool | Yes, capped by available pool; residues return to organic/P/K pools |
| Heavy N suppresses nodulation | Yes - fixation falls as soil N rises |
| Fall N / wet ground denitrification | `dailyDenitrificationLossKgHa` and `nutrientMassBalance` are live in the soil flux; fall anhydrous is gated by `fallAnhydrousAllowed` |

## Findings

No new defect in this stage. The `alfalfa` fixation relief at harvest is applied but soybean's
0.6 fixation is not repeated there; the net pool effect is bounded by the pool cap and the
40 lb/ac credit (observed, source-verified, not a proven imbalance).

## Verdict

Supported. The 30/40 authority, uptake shapes, fixation, stress and harvest export are live;
magnitudes stay provisional (`nutrientCalibrationHooks`).
