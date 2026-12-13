# Stages 5-8 - Economics, treatment, loss/quality, resistance, beneficials (PVY / blackleg)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**.

## Stage 5 - Economic threshold and treatment

| Check | Evidence | Result |
|---|---|---|
| Threshold formula | `economicThresholdPressure` (`pests.ts:1022-1059`) | Pass as math |
| Vertebrate floor | `economicThresholdForSpecies` (`wildlife.ts:322-339`) | Pass (live, unrelated to these profiles) |
| PVY/blackleg threshold | `pestTreatmentDecision` in the scout card (`field-work-advisory.ts:176`) when the profile is named; with crop value 660,000¢/acre the PVY threshold is `3800/(660000*0.3*0.55) = 0.035` and blackleg `3200/(660000*0.28*0.5) = 0.035` (source arithmetic) | Advisory only |
| Charges 3,800 / 3,200¢/acre from state | **No.** The only path that charges `pestTreatmentChargeCents` is `weedCompletionCharges` on `operation === 'weed'` (`agronomy.ts:773-815`), and it can only see a settled profile; provisional profiles are never settled (`pests.ts:544-546`). A `spray_field` pass charges product inventory value (`crop-operations.ts:932-971`) | PP-2 |
| Distinct treatment action | None: any fungicide pass is generic and `sprayControlRecently(..., 'disease')` does not distinguish PVY/blackleg from late blight (`crop-zones.ts:1975-2008`) | PP-2 |
| Caller-supplied efficacy/cost | No spray-effect argument carries either | Pass |

## Stage 6 - Crop loss and quality

| Check | Evidence | Result |
|---|---|---|
| Pressure reaches persisted lot quality | No: provisional profiles never write stand or field state (stage 4) | PP-1 |
| Severe outbreak lowers grade or bushels | No PVY/blackleg term exists in `harvestQualityOverlay` (potato branch `crop-quality.ts:913-949`) or in `applyHarvestCompletion` (`crop-completion-harvest.ts:936-1003` covers wheat/barley, potato blight, corn/soybean, dry bean/sunflower) | PP-1 |
| Every outlet enforces the same gates | `effectiveGradeForLot` (`drying.ts:1383`) enforces only persisted lot truth; none is PVY/blackleg | Not applicable |
| Loss settled rather than reported | No report claims a PVY/blackleg loss; the source comment says it is not claimed (`pests.ts:437-441`) | Honest |

## Stage 7 - Resistance

| Check | Evidence | Result |
|---|---|---|
| `resistanceFactorAfterSpray` live | `agronomy.ts:620` (used `:1685`), `spatial-nutrients-spray-health.ts:861` | Pass (generic, per mode of action) |
| Constants | `application-constraints.ts:1794-1826` | Pass |
| PVY/blackleg-specific persistence | None: resistance is per chemical mode, not per pathogen; there is no PVY/blackleg efficacy channel to penalize | Gap, subsumed by PP-1 |
| `projectResistanceTrajectory` advisory | No production caller (`pests.ts:1192`) | Correct |

## Stage 8 - Beneficials and wildlife

| Check | Evidence | Result |
|---|---|---|
| Live beneficial suppression | `cropRelevantBeneficialSuppression` (`beneficials.ts:335`) -> `fieldPestSuppression` (`agronomy.ts:817`) | Pass generically |
| Targets these pests | `BENEFICIAL_PROFILES` target only `soybean_aphid`/`corn_rootworm` (`beneficials.ts:24-57`), so no release targets PVY/blackleg and releases on potato are refused (`:149-151`) | Gap, subsumed by PP-1 |
| `beneficialFieldFactor` advisory | Scout and release view only (`field-work.ts:789-793`) | Correct |
| Wildlife | `wildlifeFieldFactor` (`wildlife.ts:506`) independent of these profiles | Not applicable |

## Verdict for stages 5-8

The economic values are published but never charged or settled for these profiles (PP-2); no loss channel exists (PP-1); the generic resistance and beneficial systems do not name them.
