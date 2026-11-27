# Verification — precision-agronomy farmer

## Evidence classes

- **source-verified** — read from a local mirror of current `src/farmbench` copied during this audit.
- **committed-artifact** — non-test `lat.md/` docs (precision-agronomy, information-programs, crops, weather, spatial-realism/internals, land-water, compliance-trade, tool-catalog/plumbing/domains, finance, agent-readiness, remediation-state, code-quality-improvements) and root README/CHANGELOG.
- **historical** — prior audit folders, not authority.
- **runtime-probed** — none. No seed/ruleset/opening/horizon committed; no `bun test`, check chain, CLI, dispatcher or live model.

## Symbol existence check (section 4)

All cited symbols exist at their cited owners: `infoEconomyToolEntries` (`tools/registry/info-economy.ts:255`), `sensorNoiseMultiplier` (`engine/info-sensors.ts:161`), `subscriptionNoiseMultiplier` (`engine/info-subscriptions.ts:151`), `adviceObservation` (`engine/info-network.ts:315`), `infoAdviceToolEntries` (`tools/registry/info-advice.ts:201`), `infoValueToolEntries` (`tools/registry/info-value.ts:34`), `createSoilTestRecord`/`soilTestResultAvailable`/`addSoilTestBusinessDays`/`interpolateSoilTestIdw` (`engine/soil-test.ts:343/430/316/512`), `buildManagementZones`/`variableRatePrescription` (`engine/soil-variable-rate.ts:74/216`), `fieldWorkToolEntries` (`tools/registry/field-work.ts:108`), `variableRateApply` (`tools/registry/observability-variable-rate.ts:18`), `orderImagery`/`applyImageryPrescription`/`imageryAlerts` (`engine/imagery.ts:140/253/356`), `irrigationZoneIds`/`setVariableIrrigation`/`settleVariableIrrigation` (`engine/variable-irrigation.ts:42/138/99`), `sensorIrrigationAdvice` (`engine/sensor-irrigation.ts:65`), `cropAnimalExpansionToolEntries` (`tools/registry/crop-animal-expansion.ts:63`), `releaseBeneficials`/`beneficialFieldFactor` (`engine/beneficials.ts:119/268`), `installWildlifeControl`/`wildlifeFieldFactor` (`engine/wildlife.ts:570/430`), `advancePestPressure` (`engine/pests.ts:23`), `checkApplicationLabel` (`engine/application-constraints.ts:343`), `createStripTrialRecord`/`stripTrialEstimate`/`STRIP_TRIAL_MIN_YEARS` (`engine/strip-trials.ts:63/148/30`), `buildObservation` (`engine/observe.ts:2280`), `noticeEnablingTool` (`engine/observe-alerts.ts:2310`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` (`engine/scoring.ts:968`). No cited symbol was stale or absent.

## Additional source-derivable facts

- `STRIP_TRIAL_MIN_YEARS = 1`, `MAX = 3`, replicates 2–6; `stripTrialEstimate` requires `clock.yearIndex > yearIndex` to emit a completed-year result — source-verified horizon defect F08-01.
- `NO_MANAGEMENT_ZONES` at `engine/imagery.ts:287` names `soil_test` with `args.samplingMode:'precision_grid'`.
- `variable_rate_apply` persists `unit:'lb/ac'` prescriptions and deterministic audit ids; `createFertilizerWorkOrder` (`tools/registry-work-orders.ts:960-986`) reads them with `rateSource:'prescription'`.
- `fieldPrescriptionRatesByZone` (`engine/soil-variable-rate.ts:383`) has no callers, but the live VRA consumption path is `prescriptionRatePerAcre` — this is an unwired helper, not a broken loop.
- `checkApplicationLabel` is re-exported by `tools/work-order-label-checks.ts` and used in work-order label checks.
- `observe-views.ts` aggregates 20+ alert sources but no strip-trial alert.

## Limits

No dispatcher path was executed and no fixed-seed 365-day season was run. Source reasoning establishes the horizon impossibility and the advisory-only information seam, but cannot prove a tool path succeeds or that information spending is profitable.
