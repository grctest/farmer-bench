# Stages 5-8 - Economics, treatment, loss/quality, resistance, beneficials (dry bean sclerotinia)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**.

## Stage 5 - Economic threshold and treatment

| Check | Evidence | Result |
|---|---|---|
| Threshold formula | `economicThresholdPressure` (`pests.ts:1022-1059`) | Pass |
| Vertebrate floor | `economicThresholdForSpecies` (`wildlife.ts:322-339`) | Pass (live) |
| Sclerotinia threshold | Scout card `pestTreatmentDecision` (`field-work-advisory.ts:176`); dry bean 70,000¢/acre -> 0.305, sunflower 55,000 -> 0.388 (source arithmetic) | Advisory/alert |
| Charges 3,200¢/acre from state | **No.** `weedCompletionCharges` only prices `operation === 'weed'` (`agronomy.ts:773-815`); a fungicide is a `spray` order and posts product inventory value (`crop-operations.ts:932-971`). The only route to the 3,200 figure is a chemistry weed pass on a field whose settled profile is sclerotinia (`agronomy.ts:797-811`) | DS-3 |
| Label/PHI/REI/buffer | `checkZoneSprayBlocks`/`checkStandardSprayBlocks` (`work-order-label-checks.ts:363`, `514`); blocking set `:276-283` | Pass |
| Calibration | `calibrationOverdue('sprayer', ...)` (`crop-operations.ts:885-898`) | Pass |
| Caller-supplied efficacy/cost | No spray-effect argument for either | Pass |

## Stage 6 - Crop loss and quality

| Check | Evidence | Result |
|---|---|---|
| Surviving pressure reaches persisted quality | Infection pressure enters the quality product through `fieldPestQuality`/`advanceFieldCrop` (`agronomy.ts:1663-1706`, `:1950-1987`) and `cumulativeQuality` (`phenology.ts:726`) | Pass |
| Severe outbreak lowers grade/value (whole field) | `diseaseSeverityYieldFactor(pressure, 0.25)` -> factor < 0.92 gives `US No. 2`; `sclerotiniaTimingGrade` gives `sample` at >= 0.55 and value 0.6 (`crop-quality.ts:2054-2072`); sprayed lot gets the 0.6 efficacy credit (`crop-completion-harvest.ts:1058-1060`) | Pass |
| Severe outbreak lowers grade/value (zoned, default) | No sclerotinia branch in `settleZonedHarvest` (`crop-zone-commit.ts:467-533`) | DS-1 |
| Max loss consumed | `diseaseSeverityYieldFactor` multiplies by `maxYieldLossPct` (`yield.ts:463`) | Pass |
| Every outlet enforces the same gate | `effectiveGradeForLot` (`drying.ts:1383`), `markets.ts:874`/`:1036` | Pass |

## Stage 7 - Resistance

| Check | Evidence | Result |
|---|---|---|
| `resistanceFactorAfterSpray` live | `agronomy.ts:620`/`:1685`; `spatial-nutrients-spray-health.ts:861` | Pass |
| Constants | `application-constraints.ts:1794-1826` | Pass |
| Real penalty on repeat same-mode sprays | Efficacy reduction (`agronomy.ts:1052-1054`), booking block at >= 0.9 (`field-work-resistance.ts:24`, `259-271`) | Pass |
| Cross-season carry | Prior-year map (`agronomy.ts:633-672`); invariant (`invariants.ts:645-648`) | Pass |

## Stage 8 - Beneficials and wildlife

| Check | Evidence | Result |
|---|---|---|
| Live beneficial suppression | `cropRelevantBeneficialSuppression` (`beneficials.ts:335`) -> `agronomy.ts:817` -> `:1687-1692` | Pass generically |
| Targets sclerotinia | `BENEFICIAL_PROFILES` target only `soybean_aphid`/`corn_rootworm` (`beneficials.ts:24-57`); a dry-bean release is refused (`:149-151`) | Gap (no sclerotinia-targeting beneficial) |
| `beneficialFieldFactor` advisory | Scout and release view only (`field-work.ts:789-793`) | Correct |
| Wildlife | `wildlifeFieldFactor` (`wildlife.ts:506`) at `agronomy.ts:1693`; sunflower bird damage uses `wildlifeDamageRemainingForSpecies` in harvest (`crop-completion-harvest.ts:1106-1121`) | Pass |

## Verdict for stages 5-8

The whole-field loss path is strong and consumes the published max loss; the cost is not charged (DS-3), no beneficial targets the guild, and the zoned default skips the consequence (DS-1).
