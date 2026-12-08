# Verification

## What was verified
- All named symbols exist: `infoEconomyToolEntries`, `sensorNoiseMultiplier`, `subscriptionNoiseMultiplier`, `adviceObservation`, `infoAdviceToolEntries`, `infoValueToolEntries`, `publishedSensorNoiseMultiplier`; `createSoilTestRecord`, `soilTestResultAvailable`, `addSoilTestBusinessDays`, `interpolateSoilTestIdw`; `buildManagementZones`, `variableRatePrescription`; `fieldWorkToolEntries`, `variableRateApply`; `orderImagery`, `applyImageryPrescription`, `imageryAlerts`; `irrigationZoneIds`, `setVariableIrrigation`, `settleVariableIrrigation`; `sensorIrrigationAdvice`; `releaseBeneficials`, `beneficialFieldFactor`; `installWildlifeControl`, `wildlifeFieldFactor`; `advancePestPressure`; `checkApplicationLabel`, `sprayDriftDecision`; `createStripTrialRecord`, `stripTrialEstimate`, `STRIP_TRIAL_MIN_YEARS`, `stripTrialAlerts`, `stripTrialYearReady`; `noticeEnablingTool`.
- Strip-trial decision path read directly: confidence thresholds (`strip-trials.ts:226-231`) and decision guard (`:251-257`) prove 1- and 2-year trials cannot produce a recommendation (F08-01).
- Noise multipliers are consumed only by observation/advice paths (F08-02).
- `sprayDriftDecision` is exported twice (F08-L2).

## What was NOT verified
- No 365-day run, dispatcher probe, `bun test`, check chain, model provider or lat CLI.
- Whether information spending pays (economic result) is unproven.
- Imagery/VRI runtime settlement and the `NO_MANAGEMENT_ZONES` message text.
- Prior F08 notes were used only as leads and re-checked where possible.

## rg queries used
- `export (const|function) (infoEconomyToolEntries|sensorNoiseMultiplier|subscriptionNoiseMultiplier|adviceObservation|infoAdviceToolEntries|infoValueToolEntries|publishedSensorNoiseMultiplier)` over `src/farmbench`
- `export (const|function) (createSoilTestRecord|soilTestResultAvailable|addSoilTestBusinessDays|interpolateSoilTestIdw)`
- `export (const|function) (buildManagementZones|variableRatePrescription)`
- `export (const|function) (orderImagery|applyImageryPrescription|imageryAlerts)`
- `export (const|function) (irrigationZoneIds|setVariableIrrigation|settleVariableIrrigation)`
- `export (const|function) (releaseBeneficials|beneficialFieldFactor|installWildlifeControl|wildlifeFieldFactor|advancePestPressure|checkApplicationLabel|sprayDriftDecision)`
- `export (const|function) (createStripTrialRecord|stripTrialEstimate|STRIP_TRIAL_MIN_YEARS|stripTrialAlerts|stripTrialYearReady)`
- `sensorNoiseMultiplier|publishedSensorNoiseMultiplier` and `subscriptionNoiseMultiplier` over `src/farmbench`

## Evidence summary
- Source-verified: registry wiring, strip-trial confidence math, noise consumer trace, duplicate export.
- Committed-artifact: none.
- Runtime-probed: none.
- Historical: F08 notes used only as leads.

## Fixed setup
seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime not re-probed.

## Enhancement pass

Re-verified (source-verified):

- F08-01: `strip-trials.ts:33-35`, `:226-231`, `:251-257`, `:196`, `:39-46`; variety validation `info-economy.ts:848-887`. The decision path is unreachable for 1- and 2-year trials and the empty-trial `nextResultYearIndex` is one year late.
- F08-02: `sensorNoiseMultiplier`/`subscriptionNoiseMultiplier` consumers are `info-economy.ts:568,642,946-952`, `observe.ts:3036` and `sensor-irrigation.ts:187`; no settlement or sale path consumes them.
- F08-L2: `sprayDriftDecision` is exported from both `application-constraints.ts:43` and `community.ts:787`.
- `NO_MANAGEMENT_ZONES` (`imagery.ts:292-302`) does name `enablingTool: 'soil_test'` with `samplingMode: 'precision_grid'`, so the stage-ground-truth expectation holds (the original verification said it was unchecked).

Could not be re-verified: information-spend profitability, trial runtime settlement, and any 365-day outcome - no dispatcher probe or model provider was run.

Queries used: `sensorNoiseMultiplier|subscriptionNoiseMultiplier|publishedSensorNoiseMultiplier`, `export function sprayDriftDecision`, `STRIP_TRIAL_MIN_YEARS`, `NO_MANAGEMENT_ZONES`.

Evidence-class summary: source-verified 3 confirmed; committed-artifact 0; runtime-probed 0; historical 0.
