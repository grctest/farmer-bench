# Verification - dry bean sclerotinia

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime behaviour: **not re-probed**. No `bun test`, harness probe, model
  provider or lat CLI was run.

## What was verified

- `dry_bean_sclerotinia` profile fields, hosts and susceptible stages.
- `crop-zones#cropWeatherStress` profile selection and
  `diseaseInfectionPressure`.
- `withStandTelemetry` merge semantics and the agronomy telemetry payload.
- The dry-bean/sunflower harvest branch: `sclerotiniaDiseasePressure`,
  `diseaseSeverityYieldFactor`, protectant credit, timing grade and the
  `settledValueFactor` product.
- Alerts and spray window: `crop:head_rot:*`, `cropSprayWindowAlert`,
  `CROP_SPRAY_WINDOWS.dry_bean`.
- Production callers of every named advisory/settlement helper, resistance and
  beneficial/wildlife paths.

## What could not be verified

- Runtime success of any dispatcher path (not probed).
- Entity profitability over 365 days (one seed, no runtime; control cost is not
  charged from state).
- Invariant survival across the year boundary.

## Queries / reads used

- Grep: `advancePestPressure|diseaseInfectionPressure|sclerotiniaDiseasePressure|pestSettlementEconomics|pestObservationAlerts|profileForCropState|pestWeatherGrowthFactor|pestSettledValueFactor|pestCropValueCentsPerAcre|pestAdvisoryPressure`
- Grep: `pestDailyGrowth|pestDegreeDayPressure|pestLossBand|projectResistanceTrajectory|pestTreatmentDecision|economicThresholdPressure`
- Grep: `infectionPressure|leafWetnessHours`
- Grep: `pestTreatmentChargeCents|weedSpeciesTreatmentChargeCents|ledgerRecordsWeedCharge|weedChargeMemo`
- Direct reads: `engine/pests.ts`, `engine/crop-completion-harvest.ts`,
  `engine/crop-zones.ts`, `engine/agronomy.ts`, `engine/observe-alerts.ts`,
  `engine/beneficials.ts`, `engine/application-constraints.ts`,
  `engine/phenology.ts`, `tools/registry/field-work.ts`,
  `tools/registry/field-work-advisory.ts`, `tools/registry/field-work-resistance.ts`,
  `tools/registry/info-economy.ts`, `tools/registry-work-orders.ts`,
  `lat.md/precision-agronomy.md`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified against current source (no runtime re-probe): profile and hosts
(`pests.ts:489-503`), telemetry stickiness (`agronomy.ts:1973-1975`,
`crop-zones.ts:1534-1545`), harvest sclerotinia settlement and timing
(`crop-completion-harvest.ts:1029-1073`), head-rot and window alerts
(`observe-alerts.ts:1259-1299`), profile treatment charge
(`agronomy.ts:770-812`, `pests.ts:304-312`), wetness fallback
(`pests.ts:569-590`), and sunflower readouts (`observability.ts:658-667`,
`:2818-2830`).

Not re-verified: any dispatcher/runtime outcome, 365-day economics or
year-boundary invariants; no probe was authorised.

Queries/reads used: grep `dry_bean_sclerotinia`,
`infectionPressure|leafWetnessHours`, `weedCompletionCharges|pestTreatmentChargeCents`,
`CROP_SPRAY_WINDOWS`, `settledPestProfileId`, `sclerotiniaPressure`; direct
reads of the cited ranges.

Evidence-class summary: source-verified for all enhancement dispositions; 0
committed-artifact, 0 runtime-probed, 0 historical.
