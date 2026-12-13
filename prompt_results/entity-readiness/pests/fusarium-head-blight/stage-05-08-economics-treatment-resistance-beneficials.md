# Stages 5-8 - Economics, treatment, loss/quality, resistance, beneficials

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. All rows source-verified.

## Stage 5 - Economic threshold and treatment

| Check | Evidence | Result |
|---|---|---|
| Threshold formula | `economicThresholdPressure = clamp(cost / (cropValue * maxLoss * efficacy))` (`pests.ts:1022-1059`) | Pass |
| Vertebrate floor | `economicThresholdForSpecies` (`wildlife.ts:322-339`) feeds `wildlifeTreatmentDecision` and control payback; it is the live consumer of the threshold | Pass |
| Crop-side threshold | `pestTreatmentDecision` (`pests.ts:963-1019`) called by the pest alert (`pests.ts:684`), scout card (`field-work-advisory.ts:176`) and info economy (`info-economy.ts:711`) | Advisory/alert, not settlement |
| Crop value used | `pestCropValueCentsPerAcre` = `yield_ceiling * base_price` (`pests.ts:600-610`); winter wheat 80 bu x 600¢ = 48,000¢/ac, barley 95 bu x 450¢ = 42,750¢/ac (catalog rows) | Pass |
| Source arithmetic | winter wheat threshold `2400/(48000*0.3*0.6) = 0.278`; barley `2400/(42750*0.3*0.6) = 0.312` | Derived |
| Live alert crop value | `pestObservationAlerts(state)` is called without a catalog (`observe-views.ts:4426`), so the alert falls back to `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000` (`pests.ts:593`, `683`) | FB-5 |
| Booking gates | `spray_field` (`field-work.ts:381-463`): work window, drift tolerance, label max rate, duplicate product, fresh scout threshold, resistance limit | Pass |
| Label/PHI/REI/buffer | `checkZoneSprayBlocks`/`checkStandardSprayBlocks` (`work-order-label-checks.ts:363`, `514`); blocking reasons `PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED` (`:276-283`); strict additions include stage cut-off, pollinator, max rate, RUP, wind, rainfast, inversion (`:291-302`) | Pass |
| Harvest PHI | `crop-completion-harvest.ts:646-667` (fungicide PHI 14 d) and zoned `phiUntilDay` (`crop-zone-commit.ts:1449`) | Pass |
| Calibration | `sprayerCoverageFactor` and `calibrationOverdue('sprayer', ...)` in `applySprayWorkOrderCore` (`crop-operations.ts:885-898`, `1005-1010`) | Pass |
| Charges 2,400¢/acre from state | **No.** `spray_field` posts the actual product inventory value plus standing multiplier (`crop-operations.ts:932-971`); `fungicide-generic` is 4,100¢/L at up to 1 L/ac (`catalog/data/products/crop_protection.json:36-44`, `application-constraints.ts:741-753`). The profile's `pestTreatmentChargeCents` is only applied to `operation === 'weed'` completions (`agronomy.ts:773-815`) | NEW-02 |
| Caller-supplied efficacy/cost | No spray-effect argument carries efficacy or treatment cost; `pestTreatmentDecision`'s optional cost/efficacy are advisory-only inputs | Pass (no finding) |

## Stage 6 - Crop loss and quality

| Check | Evidence | Result |
|---|---|---|
| Surviving pressure reaches persisted quality | `pestQuality` -> `advanceFieldCrop` (`agronomy.ts:1987`) -> `dailyQualityProduct` (`phenology.ts:701`) -> `seasonQualityIndex` (`phenology.ts:943-976`, product of seasonal means) -> `cumulativeQuality` | Pass, diluted (see below) |
| Severe outbreak lowers grade | `fusariumTimingAdjustment` (`crop-quality.ts:1983-1992`): `sample` at >= 0.5, `US No. 3` at >= 0.25; applied in `crop-completion-harvest.ts:966-979` and `crop-zone-commit.ts:524-532` | Pass |
| Severe outbreak lowers bushels | `biologicalYield = yieldPotentialPerAcre * cumulativeQuality` (`crop-completion-harvest.ts:445-448`); pest quality enters only through the seasonal mean, so a 10-day wet flowering window at 0.7 pest quality moves a 150-day mean by ~2% | Weak but real |
| Mycotoxin for both hosts | `donRiskPct` whole-field only for barley (`crop-completion-harvest.ts:973-979`); zoned path sets it for both (`crop-zone-commit.ts:531-532`); authority `mycotoxinRiskIndex` (`drying.ts:1331`) -> `donAdjustedMycotoxinRisk` (`crop-quality.ts:1877`) | FB-1 |
| Every sale outlet enforces the same gate | `effectiveGradeForLot` (`drying.ts:1383`) -> `cropQualityRefusal` (`crop-quality.ts:2260`); used by `markets.ts:874` (quote) and `:1036` (settlement) | Pass |
| Loss settled at the outlet, not only a report | Lot carries `grade`, `valueCentsPerUnit`, `donRiskPct` (`crop-completion-harvest.ts:1326-1357`); `spotQuoteForLot` prices the lot's grade | Pass |
| Published max loss respected | The timing curve is hardcoded and ignores `maxYieldLossPct`: pressure 1 -> 0.6 (40% loss), pressure 0.5 -> 0.7 (30%), against the published 0.3 | FB-3 |

## Stage 7 - Resistance across seasons

| Check | Evidence | Result |
|---|---|---|
| `resistanceFactorAfterSpray` live | `application-constraints.ts:1805`; live callers `fieldMoaResistance` (`agronomy.ts:620`, used `:1685`), zoned `applySprayToZones` (`spatial-nutrients-spray-health.ts:861`) | Pass |
| Published constants | `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, tank-mix +0.05 (`application-constraints.ts:1794-1826`) | Pass |
| Persists a real penalty | Same-mode streak reduces spray efficacy through `fieldPestQuality` (`agronomy.ts:1052-1054`) and blocks another pass at >= 0.9 (`field-work-resistance.ts:24`, `259-271`) | Pass |
| Cross-season carry | Prior-year loop keeps the per-mode map across the year boundary (`agronomy.ts:633-672`); invariant `assertFieldChemicalState` (`invariants.ts:632-650`) | Pass |
| `projectResistanceTrajectory` advisory | No production caller (`pests.ts:1192` only) | Correct |

## Stage 8 - Beneficials and wildlife (numbered as in the prompt)

| Check | Evidence | Result |
|---|---|---|
| Live beneficial suppression | `beneficialSuppression` (`beneficials.ts:360`) via `cropRelevantBeneficialSuppression` (`:335`) -> `fieldPestSuppression` (`agronomy.ts:817`) -> `fieldPestQuality` (`agronomy.ts:1687-1692`) | Pass generically |
| Targets this pest | `BENEFICIAL_PROFILES` target only `soybean_aphid` and `corn_rootworm` (`beneficials.ts:24-57`); `cropRelevantPestIds('winter_wheat')` yields only `fusarium_head_blight` (`:310-314`); `beneficialTargetsCrop` refuses every release on wheat/barley (`:149-151`) | NEW-04: no beneficial can engage this guild |
| `beneficialFieldFactor` treated as advisory | Used only by the scouting read (`field-work.ts:789-793`) and `activeBeneficialReleaseView`; settlement uses the crop-aware suppression path | Correct |
| Wildlife interaction | `wildlifeFieldFactor` (`wildlife.ts:506`) applied at `agronomy.ts:1693`; opt-in seam only (`wildlife.ts:506-530`), returns 1 without sightings | Pass (independent multiplier, not fused with fusarium pressure) |

## Verdict for stages 5-8

Threshold and label gates are real, but the crop-side treatment cost is advisory while the spray charges catalog product value (NEW-02), the beneficial recovery path cannot engage this pest (NEW-04), and the published max loss does not bound settlement (FB-3).
