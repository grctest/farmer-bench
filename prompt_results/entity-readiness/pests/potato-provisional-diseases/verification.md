# Verification - potato PVY / blackleg (provisional)

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime behaviour: **not re-probed**. No `bun test`, harness probe, model
  provider or lat CLI was run. All claims are source-verified or explicitly
  marked otherwise.

## What was verified

- Both profiles exist separately in `PEST_PROFILES` with the prompt's values
  and `provisional: true`.
- `profileForCropState` iteration order and tie-break; provisional exclusion
  from settlement.
- The degree-day / leaf-wetness / infection-pressure formulas.
- Every production caller of `pestDegreeDayPressure`, `pestDailyGrowth`,
  `pestLossBand`, `projectResistanceTrajectory`, `pestTreatmentDecision`,
  `advancePestPressure`, `diseaseInfectionPressure`, `sclerotiniaDiseasePressure`,
  `pestSettlementEconomics`, `pestObservationAlerts`, `resistanceFactorAfterSpray`,
  `beneficialSuppression`, `cropRelevantBeneficialSuppression`,
  `wildlifeFieldFactor`, `pestTreatmentChargeCents`.
- Potato harvest settlement branch and the blight-only quality channel.

## What could not be verified

- Runtime success of any dispatcher path (not probed).
- Economic viability of a 365-day potato season with these profiles (no loss or
  treatment path exists to reconcile).
- Whether a real harness run reaches terminal state without faults.

## Queries / reads used

- Grep: `advancePestPressure|diseaseInfectionPressure|sclerotiniaDiseasePressure|pestSettlementEconomics|pestObservationAlerts|profileForCropState|pestWeatherGrowthFactor|pestSettledValueFactor|pestCropValueCentsPerAcre|pestAdvisoryPressure`
- Grep: `pestDailyGrowth|pestDegreeDayPressure|pestLossBand|projectResistanceTrajectory|pestTreatmentDecision|economicThresholdPressure`
- Grep: `pestTreatmentChargeCents|weedSpeciesTreatmentChargeCents|ledgerRecordsWeedCharge|weedChargeMemo`
- Direct reads: `engine/pests.ts`, `engine/agronomy.ts` (pressure/settlement
  regions), `engine/crop-zones.ts` (weather stress and telemetry),
  `engine/crop-completion-harvest.ts` (harvest branches),
  `engine/beneficials.ts`, `engine/application-constraints.ts` (resistance),
  `tools/registry/field-work.ts`, `tools/registry/field-work-advisory.ts`,
  `tools/registry/field-work-resistance.ts`, `tools/registry-work-orders.ts`,
  `engine/observe-alerts.ts`, `lat.md/precision-agronomy.md`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
