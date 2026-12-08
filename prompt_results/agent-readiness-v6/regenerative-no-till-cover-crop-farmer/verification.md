# Verification: regenerative no-till / cover-crop farmer

## What was verified

- Tillage policy persists on the field (`field-work.ts:1686`) and is consumed by the agronomy tick (`agronomy-field-weather.ts:161`), scheduler fuel (`scheduler/index.ts:2357`) and phosphorus stratification (`agronomy.ts:1449`); `till` is refused under no-till (`registry-work-orders.ts:531`, `hire-contractor.ts:298`).
- Intercropping has catalog profiles (`intercropping.ts:42`), planting (`162`), termination with a minimum age (`432-451`) and a live quality factor (`499`, used `agronomy.ts:1764`).
- Amendments have profiles (`soil-amendments.ts:28`), a paid application (`221`), uptake/water/N-credit factors (`478`, `494`, `508`) consumed by agronomy (`agronomy.ts:1762-1764`, `2008`, `1363`).
- Cover N credit (`soil.ts:942`) and cover fraction (`soil.ts:1369`) are consumed in source (`crop-operations.ts:1428`, `agronomy-field-weather.ts:303`).
- Rotation history is written and consumed (`field-history.ts:138`, `516`; `crop-quality.ts:640`).
- Harvest grading (`crop-quality.ts:2682`) and nutrient export (`crop-nutrients.ts:331`) run on completion.
- `cropPlanLedgerVariance` matches postings by structured `fieldId` (`crop-plan.ts:267`).

## What was not verified

- No runtime probe: seed 42 / 365-day terminal state and full dispatcher acceptance are **not re-probed**.
- Economic viability (profitability of the regenerative rotation) is not established.
- Livestock, bees, greenhouse and processing were out of scope.

## Search queries used

- `grep TILLAGE_POLICIES|tillagePolicyFor|coverCropNitrogenCredit|amendmentUptakeFactor|amendmentWaterFactor|amendmentNitrogenCredit|intercropFactor|INTERCROP_PROFILES|AMENDMENT_PROFILES|cropPlanLedgerVariance|coverFractionForField|nitrateLeachingKgHa|harvestGradeForCrop`
- `grep export function (plantIntercrop|terminateIntercrop|applySoilAmendment|recordCropPlan|cropPlanBudget|applyCropNutrientUptake|settleCropNutrientsAtHarvest|rotationPenaltyForFieldZone|rotationAcceptance|refinedRotationQualityFactor|applyCropWorkOrderCompletion|applyFieldOperationCompletion|runScheduler|createAgronomySystem)`
- `grep tillagePolicySettlement|tillageStratifiesPhosphorus|tillageFuelMultiplier`
- `grep tillageSystemForbids|assertTillageSystem|tillageConflictReason|TILLAGE_FORBIDDEN_OPERATIONS`
- `grep function postingFieldId|postingFieldId`

## Evidence summary

| Claim | Evidence class |
| --- | --- |
| Tillage policy shapes real agronomy/scheduler behavior | source-verified (`agronomy-field-weather.ts:161`, `scheduler/index.ts:2357`) |
| No-till refuses `till` | source-verified (`registry-work-orders.ts:531`) |
| Amendment/cover factors reach uptake | source-verified (`agronomy.ts:1762-1764`) |
| F22-01 does not reproduce | source-verified (`crop-plan.ts:23-27`, `267`) |
| Cover N credit ignores biomass | source-verified (`intercropping.ts:455-466`) |
| Persona profitability | not established |

## Fixed setup

Seed 42, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime: not re-probed.

## Enhancement pass

**Re-verified (source-verified):**

- R-01: `postingFieldId` returns the structured `posting.fieldId` (`crop-plan.ts:23-27`) and
  `cropPlanLedgerVariance` filters on it (`:267`); F22-01 does not reproduce.
- R-02: no `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` or
  `navigation.md` exists directly under `lat.md/` (directory read).
- R-03: `terminateIntercrop` reads `field.forageKgHa` (`intercropping.ts:455`) but banks
  `profile.nitrogenCreditKgHa` unconditionally (`:459`); residue uses biomass (`:467`).
- Stage citations spot-checked against current source: `tillagePolicyFor` (`tillage-policy.ts:68`),
  `tillageSystemForbids` (`:98`), `tillageStratifiesPhosphorus` (`:122`), `tillagePolicySettlement`
  (`:144`), `coverCropNitrogenCredit` (`soil.ts:942`), `coverFractionForField` (`soil.ts:1369`),
  `harvestGradeForCrop` (`crop-quality.ts:2682`), `refinedRotationQualityFactor` (`:640`),
  `rotationAcceptance` (`field-history.ts:138`), `rotationPenaltyForFieldZone` (`:516`),
  `settleCropNutrientsAtHarvest` (`crop-nutrients.ts:331`).
- NEW-01: only `crop-completion-harvest.ts:284`, `:325` writes `posting.fieldId` (via
  `withPostingFieldId`); `cropPlanLedgerVariance` sums lots by `productId` alone (`crop-plan.ts:276-278`).

**What could not be re-verified:** seed-42 365-day outcomes and dispatcher acceptance; runtime was
not re-probed (no probe authorized). Economic viability remains not established.

**Queries used:** `grep` for `withPostingFieldId|postingFieldId`, `cropPlanLedgerVariance`,
`tillagePolicyFor|tillageSystemForbids|tillagePolicySettlement|tillageStratifiesPhosphorus`,
`coverCropNitrogenCredit|coverFractionForField|nitrateLeachingKgHa`,
`harvestGradeForCrop|refinedRotationQualityFactor`, `settleCropNutrientsAtHarvest|applyCropNutrientUptake`,
`rotationPenaltyForFieldZone|rotationAcceptance`; direct reads of `crop-plan.ts:1-60`, `:230-289`,
`intercropping.ts:1-110`, `:400-529`, `crop-completion-harvest.ts:250-349`.

**Evidence classes:** source-verified for R-01, R-02, R-03 and NEW-01; committed-artifact: none;
runtime-probed: none; historical: prior F22-01 note (re-derived and not reproduced).
