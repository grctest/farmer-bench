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
