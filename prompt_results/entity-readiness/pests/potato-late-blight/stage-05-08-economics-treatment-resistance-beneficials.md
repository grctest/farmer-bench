# Stages 5-8 - Economics, treatment, loss/quality, resistance, beneficials (potato late blight)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**.

## Stage 5 - Economic threshold and treatment

| Check | Evidence | Result |
|---|---|---|
| Threshold formula | `economicThresholdPressure` (`pests.ts:1022-1059`) | Pass |
| Vertebrate floor | `economicThresholdForSpecies` (`wildlife.ts:322-339`) | Pass (live) |
| Potato threshold | `pestTreatmentDecision` via `pestObservationAlerts` (`pests.ts:684`) and scout card (`field-work-advisory.ts:176`); at 660,000¢/acre the threshold is 0.018 | Advisory/alert |
| Alert crop value | Live call passes no catalog (`observe-views.ts:4426`), so 100,000¢ is used (`pests.ts:593`) and the threshold becomes `4200/(100000*0.5*0.7) = 0.12`, 6.6x the true value | PB-4 |
| Label/PHI/REI/buffer | `checkZoneSprayBlocks`/`checkStandardSprayBlocks` (`work-order-label-checks.ts:363`, `514`); blocking reasons `PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED` (`:276-283`); `fungicide-blight` PHI 7 d, 20 m buffer, potato-only (`application-constraints.ts:754-768`) | Pass |
| Stage window vs spray window | `fungicide-blight.stageWindow = ['vegetative','flowering']`, `stageCutoffStage = 'flowering'` (`application-constraints.ts:761-762`) while `CROP_SPRAY_WINDOWS.potato` keeps advising until 14 days after flowering (`pests.ts:1271-1281`) | NEW-C |
| Calibration | `calibrationOverdue('sprayer', ...)` and `sprayerCoverageFactor` (`crop-operations.ts:885-898`, `1005-1010`) | Pass |
| Charges 4,200¢/acre from state | **No.** The pass posts product inventory value (`crop-operations.ts:932-971`): `fungicide-blight` 4,800¢/L up to 1.2 L/ac = up to 5,760¢/acre, or `fungicide-generic` 4,100¢/L up to 1 L/ac | NEW-A |
| Caller-supplied efficacy/cost | No such spray-effect argument; efficacy is state-derived (`crop-operations.ts:1005-1078`) | Pass |

## Stage 6 - Crop loss and quality

| Check | Evidence | Result |
|---|---|---|
| Pressure reaches persisted quality | `potatoBlightQuality` multiplies `pestQ` (`agronomy.ts:1707-1709`), which enters `advanceFieldCrop` (`:1987`) and `cumulativeQuality` (`phenology.ts:726`, seasonal means) | Pass |
| Severe outbreak lowers grade | `potatoCureOutcome` grades `sample` at blight >= 0.55 or storability < 0.55 (`crop-quality.ts:180-185`), applied at harvest (`crop-quality.ts:913-949`); `potatoBlightTimingAdjustment` grades `sample` at >= 0.55 and `US No. 2` at >= 0.3 (`crop-quality.ts:2027-2033`) | Pass |
| Lowers quantity | `quantityFactor` is 1 for potato (`crop-quality.ts:936`); loss arrives through `cumulativeQuality` in `biologicalYield` (`crop-completion-harvest.ts:445-448`) and through value/grade | Partial |
| Every outlet enforces the same gate | `effectiveGradeForLot` (`drying.ts:1383`) used by `markets.ts:874`/`:1036`; potato outlet matrix (`POTATO_GRADE_OUTLET_ROWS`, `crop-quality.ts:2364-2380`) is reported only as `potatoGradeAdvisory` (`markets-specialty.ts:1603-1627`) | NEW-E |
| Published max loss respected | `potatoBlightQuality = 1 - 0.6*pressure` bottoms at 0.4 (60% loss) against the published 0.5 (`crop-quality.ts:106-109`); the cure and timing curves stay within 0.5 | NEW-D |
| Loss settled at the outlet | Lot grade and value persist; `effectiveGradeForLot`/`spotQuoteForLot` price them | Pass |

## Stage 8 - Beneficials and wildlife

| Check | Evidence | Result |
|---|---|---|
| Live beneficial suppression | `cropRelevantBeneficialSuppression` (`beneficials.ts:335`) -> `fieldPestSuppression` (`agronomy.ts:817`) -> `fieldPestQuality` (`agronomy.ts:1687-1692`) | Pass generically |
| Targets this pest | `BENEFICIAL_PROFILES` target only `soybean_aphid`/`corn_rootworm` (`beneficials.ts:24-57`); `potato_blackleg`/`potato_pvy`/`potato_late_blight` are never targets, so a potato release is refused unless a targeted guild happens to be in the crop's profile list | Gap shared with the pest engine (no late-blight beneficial) |
| `beneficialFieldFactor` advisory | Used by scouting (`field-work.ts:789-793`) and release view only | Correct |
| Wildlife | `wildlifeFieldFactor` (`wildlife.ts:506`) at `agronomy.ts:1693`; opt-in seam | Pass |

## Stage 7 - Resistance

| Check | Evidence | Result |
|---|---|---|
| `resistanceFactorAfterSpray` live | `application-constraints.ts:1805`; `fieldMoaResistance` (`agronomy.ts:620`, used `:1685`) and zoned `spatial-nutrients-spray-health.ts:861` | Pass |
| Constants | `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, tank-mix +0.05 (`application-constraints.ts:1794-1826`) | Pass |
| Real penalty | Efficacy floor `max(0.5, 1 - resistance)` (`agronomy.ts:1052-1054`); booking block at >= 0.9 (`field-work-resistance.ts:24`, `259-271`) | Pass |
| Cross-season carry | `agronomy.ts:633-672`; invariant `invariants.ts:645-648` | Pass |
| `projectResistanceTrajectory` advisory | No caller (`pests.ts:1192`) | Correct |

## Verdict for stages 5-8

Treatment gates are real; cost parity is not (NEW-A), the alert threshold is mispriced (PB-4), the label stage window conflicts with the advised window (NEW-C) and the outlet matrix is advisory (NEW-E).
