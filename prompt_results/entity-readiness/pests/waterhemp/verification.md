# Verification - waterhemp

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime behaviour: **not re-probed**. No `bun test`, harness probe, model
  provider or lat CLI was run.

## What was verified

- `waterhemp` profile fields and host crops.
- Deterministic profile selection and tie-break order.
- Degree-day and weed growth path; the disease-only guard in
  `diseaseInfectionPressure`.
- Every production caller of `pestDegreeDayPressure`, `pestDailyGrowth`,
  `pestLossBand`, `projectResistanceTrajectory`, `pestTreatmentDecision`,
  `advancePestPressure`, `advanceWeedSeedbank`, `weedToolDecision`,
  `WEED_TOOL_ECONOMICS`, `resistanceFactorAfterSpray`, `beneficialSuppression`,
  `cropRelevantBeneficialSuppression`, `wildlifeFieldFactor`.
- Weed completion charge resolution and `settledPestProfileId` persistence.
- Harvest pest-value guard and the quality-floor semantics.

## What could not be verified

- Runtime success of any dispatcher path (not probed).
- Entity profitability over 365 days (one seed, no runtime).
- Invariant survival across the year boundary.

## Queries / reads used

- Grep: `advancePestPressure|diseaseInfectionPressure|...|pestAdvisoryPressure`
- Grep: `pestDailyGrowth|pestDegreeDayPressure|pestLossBand|projectResistanceTrajectory|pestTreatmentDecision|economicThresholdPressure`
- Grep: `resistanceFactorAfterSpray|beneficialSuppression|cropRelevantBeneficialSuppression|wildlifeFieldFactor|advanceWeedSeedbank|weedSpeciesTreatmentChargeCents|weedToolDecision|WEED_TOOL_ECONOMICS|carryoverPlantBackMet|weedChargeMemo|sprayDriftDecision`
- Grep: `pestTreatmentChargeCents|weedSpeciesTreatmentChargeCents|ledgerRecordsWeedCharge|weedChargeMemo`
- Direct reads: `engine/pests.ts`, `engine/agronomy.ts`, `engine/crop-completion-harvest.ts`,
  `engine/crop-zones.ts`, `engine/beneficials.ts`, `engine/wildlife.ts`,
  `engine/application-constraints.ts`, `engine/phenology.ts`,
  `tools/registry/field-work.ts`, `tools/registry/field-work-advisory.ts`,
  `tools/registry/field-work-resistance.ts`, `tools/registry/info-economy.ts`,
  `tools/registry-work-orders.ts`, `lat.md/precision-agronomy.md`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
