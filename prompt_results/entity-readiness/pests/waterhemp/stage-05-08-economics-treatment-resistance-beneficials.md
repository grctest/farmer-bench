# Stages 5-8 - Economics, treatment, loss/quality, resistance, beneficials (waterhemp)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**.

## Stage 5 - Economic threshold and treatment

| Check | Evidence | Result |
|---|---|---|
| Threshold formula | `economicThresholdPressure` (`pests.ts:1022-1059`) | Pass |
| Vertebrate floor | `economicThresholdForSpecies` (`wildlife.ts:322-339`) | Pass (live) |
| Waterhemp threshold | Scout card `pestTreatmentDecision` (`field-work-advisory.ts:176`); corn crop value 220 bu x 460¢ = 101,200¢/acre -> `1800/(101200*0.3*0.85) = 0.070`; soybean 70 bu x 1,150¢ = 80,500 -> 0.088 (source arithmetic) | Advisory/alert |
| Charges 1,800¢/acre from state | Only in `weedCompletionCharges` when the completed order is a weed pass and the field's settled profile is a weed (`agronomy.ts:797-811`). A mechanical weeder pass on a waterhemp-settled field is billed 1,800 instead of the 800 ladder price, and a herbicide pass 1,800 instead of 2,800 | W-02 |
| Label/PHI/REI/buffer | `checkZoneSprayBlocks`/`checkStandardSprayBlocks` (`work-order-label-checks.ts:363`, `514`); blocking set `:276-283` | Pass |
| Calibration | `calibrationOverdue('sprayer', ...)` (`crop-operations.ts:885-898`) | Pass |
| Caller-supplied efficacy/cost | No such spray-effect argument; `weedResistanceForOrder` echoes but never applies caller resistance labels (`crop-operations.ts:194-200`) | Pass |

## Stage 6 - Crop loss and quality

| Check | Evidence | Result |
|---|---|---|
| Surviving pressure reaches persisted quality | Weed pressure enters `fieldPestQuality` (`agronomy.ts:1063-1080`), then `advanceFieldCrop` (`:1987`) and `cumulativeQuality` (`phenology.ts:726`, seasonal means) | Pass |
| Species loss share | `pestQualityFloor(profile) = 1 - 0.3 = 0.7` (`pests.ts:287-293`) is only a floor on the generic pressure read (`agronomy.ts:1073-1078`), not a band scaled by waterhemp pressure | W-01 |
| Harvest weed settlement | `pestValueFactor` returns 1 when `diseasePressure <= 0` or the settled profile is a disease; when waterhemp is the persisted profile and `diseasePressure > 0`, it applies waterhemp's 0.3 band to the **disease** pressure (`crop-completion-harvest.ts:1242-1250`) | W-01 |
| Seedbank loss | Flat penalty `0.2 * seedbank` (`agronomy.ts:1032`) and `soilMemoryYieldFactor` | Pass |
| Grade | No weed grade term at harvest; loss is yield/value, not grade | Design note |
| Every outlet enforces the same gate | `effectiveGradeForLot` (`drying.ts:1383`), `markets.ts:874`/`:1036` | Pass |

## Stage 7 - Resistance

| Check | Evidence | Result |
|---|---|---|
| `resistanceFactorAfterSpray` live | `agronomy.ts:620`/`:1685`; `spatial-nutrients-spray-health.ts:861` | Pass |
| Constants | `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, tank-mix +0.05 (`application-constraints.ts:1794-1826`) | Pass |
| Real penalty | Efficacy reduction (`agronomy.ts:1052-1054`), booking block at >= 0.9 (`field-work-resistance.ts:24`, `259-271`) | Pass |
| Mechanical resistance persists | `weedResistance` stamp with same-mode streak and cross-field carrier (`crop-operations.ts:179-250`), invariant-checked (`invariants.ts:645-648`) | Pass |
| Cross-season carry | `fieldMoaResistance` prior-year map (`agronomy.ts:633-672`) | Pass |
| `projectResistanceTrajectory` advisory | No caller (`pests.ts:1192`) | Correct |

## Stage 8 - Beneficials and wildlife

| Check | Evidence | Result |
|---|---|---|
| Live beneficial suppression | `cropRelevantBeneficialSuppression` (`beneficials.ts:335`) -> `fieldPestSuppression` (`agronomy.ts:817`) -> `fieldPestQuality` (`:1687-1692`) | Pass generically |
| Targets waterhemp | `BENEFICIAL_PROFILES` target only `soybean_aphid`/`corn_rootworm` (`beneficials.ts:24-57`); no beneficial targets waterhemp, so no release can suppress it | Gap (no waterhemp-targeting beneficial) |
| `beneficialFieldFactor` advisory | Scout and release view only (`field-work.ts:789-793`) | Correct |
| Wildlife | `wildlifeFieldFactor` (`wildlife.ts:506`) at `agronomy.ts:1693`; opt-in seam | Pass |

## Verdict for stages 5-8

The weed management loop is broad and live, but the species band, charge identity and beneficial targeting are incomplete (W-01, W-02, W-06).
