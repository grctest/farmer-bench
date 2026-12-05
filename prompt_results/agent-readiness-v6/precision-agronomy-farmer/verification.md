# Verification — precision agronomy (manual source audit only)

**Runtime was NOT re-probed.** No shell/tests/lint/`lat check`/providers run. Claims are source-verified traces or labelled historical/committed.

## Symbol existence (all found)
- Registries: `info-economy.ts#infoEconomyToolEntries`, `info-advice.ts#infoAdviceToolEntries`, `info-value.ts#infoValueToolEntries`, `imagery.ts#imageryToolEntries`, `field-work.ts#fieldWorkToolEntries`, `observability-variable-rate.ts#variableRateApply`, `crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (VRI/schedule tools).
- Engine: `info-sensors.ts#sensorNoiseMultiplier/#publishedSensorNoiseMultiplier/#weatherSensorMultiplier/#createInstalledSensor/#sensorResidualCents`; `info-subscriptions.ts#subscriptionNoiseMultiplier`; `info-network.ts#adviceObservation`; `soil-test.ts#createSoilTestRecord/#soilTestResultAvailable/#addSoilTestBusinessDays/#interpolateSoilTestIdw/#settleSoilTestNitrateCredits`; `soil-variable-rate.ts#buildManagementZones/#variableRatePrescription/#persistVariableRateToField/#planFertigationZoneRates`; `imagery.ts#orderImagery/#applyImageryPrescription/#imageryAlerts`; `variable-irrigation.ts#irrigationZoneIds/#setVariableIrrigation/#settleVariableIrrigation`; `sensor-irrigation.ts#sensorIrrigationAdvice` (consumer of published multiplier); `beneficials.ts#releaseBeneficials/#beneficialFieldFactor`; `wildlife.ts#installWildlifeControl/#wildlifeFieldFactor`; `pests.ts#advancePestPressure`; `application-constraints.ts#checkApplicationLabel/#sprayDriftDecision`; `strip-trials.ts#createStripTrialRecord/#stripTrialEstimate/#STRIP_TRIAL_MIN_YEARS/#stripTrialYearReady/#stripTrialAlerts/#settleStripTrialsNight`; `observe.ts#buildObservation`; `observe-alerts.ts#noticeEnablingTool`; `ledger.ts#postLedgerEntry`; `scoring.ts#scoreFarmRun`.

## Live-caller spot checks
- `settleVariableIrrigation` ← `water-rights.ts:1749` (irrigation completion). `settleStripTrialsNight` ← `finance-system.ts:203`. `settleSoilTestNitrateCredits` ← strip-trials chain + Night. `beneficialFieldFactor` ← agronomy via `fieldPestSuppression`; `wildlifeFieldFactor` ← `agronomy.ts:1613`.
- `prescriptionRatePerAcre` ← `registry-work-orders.ts:1216` (planned-only filter — the F08-03 break).
- New prompt symbols present: `stripTrialAlerts`, `stripTrialYearReady`, `sprayDriftDecision` (application-constraints + community delegation), `publishedSensorNoiseMultiplier` (sensor-irrigation).

## Not verifiable
- Generated fallback schema keys for hand-schema-less tools (handler reads verified; JSON table not expanded, not runtime-probed).
- Any yield/profit effect of information spend (F08-02) and second-cycle runtime behaviour.
- `lat check` (not run).

## Historical disposition
- Prior imagery/sensor drift (`orderImagery` × `weatherSensorMultiplier`): **verified present** (imagery.ts:171-176).
- Prior VRI/management-zone reachability: **verified live** (`settleVariableIrrigation` caller above); consumption break is F08-03 (different seam: fertilise prescriptions).
- F08-01: estimate half resolved by `stripTrialYearReady`; decision half still open (High).
- F08-02: still open (no settlement consumer of noise precision found).
