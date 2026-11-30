# Verification — irrigation and water equipment

Runtime NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains or
live providers were run. All claims are source-derived; none asserts runtime success.

## Source checks performed

- Read current prompt file and `prompts/consequences/README.md`; read non-test
  `lat.md/*.md` docs plus root README/CHANGELOG as the implementation map.
- Searched `src/` for callers of `pumpDependentOrdersGate`, `drainageRunoffStampsFor`,
  `resolveWaterCallerInput`/`WATER_CALLER_INPUT_HANDLING`, `accrueSensorDrift`/
  `recalibrateSensor`/`SENSOR_DRIFT_ACCRUAL_PER_DAY`, `POWER_LOAD_SHEDDING_MODE`
  (definition-only or partial: drift constant referenced in-module; no Night caller
  verified; load-shedding imported in diversified-enterprises only).
- Verified live callers for `walkPivotInspection` (field-work registry),
  `servicePivot` (water-operations registry), `assertIrrigationOrderGates`
  (field-work + crop-animal-expansion registries), `winterisationStatus`/
  `burstPipeOutcome` (water registry, infrastructure registry, agronomy charges/field-weather,
  observe-alerts/views), `settleVariableIrrigation` (variable-irrigation + water-rights),
  `waterOpsAlerts` (registry + observe-views), `acquireWaterRight` + gate codes
  (water-rights + gates).

## Symbols verified (definition + live caller unless noted helper-only)

`applyIrrigateCompletion`, `irrigationVolumeLitres`, `irrigationEnergyKwh`,
`irrigationEnergyCostCents`, `irrigationWindowAdvice`, `checkIrrigationFeasibility`,
`NO_WATER_RIGHT_CODE`, `WATER_RIGHT_EXPIRED_CODE`, `acquireWaterRight`, `wellCapacityMm`,
`DEFAULT_WELL_FLOW_LPM`, `droughtSeverityForState`, `pivotUniformityFactor`,
`walkPivotInspection`, `parcelSupportsIrrigation`, `applyWinteriseCompletion`,
`winterisationStatus`, `WINTERISATION_DEADLINE_DAY`, `WINTERISATION_COST_CENTS`,
`burstActive`, `burstPipeOutcome`, `applyBurstToField`, `clearBurstFromField`,
`pipeBurstIrrigationGate`, `PIPE_BURST_IRRIGATION_CODE`, `BURST_PIPE_REPAIR_COST_CENTS`,
`BURST_REPAIR_WINDOW_DAYS`, `totalBurstRepairCostCents`, `waterSystemStatus`,
`servicePivot`, `PIVOT_SERVICE_COST_CENTS`, `PIVOT_SERVICE_GAIN`, `checkStockWater`,
`STOCK_WATER_ICE_BREAKING_CENTS`, `advanceWaterOpsNight`, `recordWateringRound`,
`waterOpsAlerts`, `sensorIrrigationAdvice`, `BASE_MOISTURE_ERROR_MM`,
`moistureNoiseMultiplier`, `setVariableIrrigation`, `settleVariableIrrigation`,
`variableIrrigationFactor`, `assertIrrigationOrderGates`, `waterToolEntries`,
`waterOpsToolEntries`, `applyMachineWear`, `machineFuelBurnL`, `fuelBurnAgainstReserve`,
`machineHoursUntilService`, `breakdownHazard`, `repairMachine`, `repairQuoteCents`,
`applyStructureWeatherDamage`, `protectAssetsFromFlood`, `repairInfrastructureAsset`,
`infrastructureOverdueDays`, `infrastructureFailureCode`, `buildObservation`, `runTick`,
`postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`.
Helper-only or partial: `pumpDependentOrdersGate`, `drainageRunoffStampsFor`,
`resolveWaterCallerInput`, `WATER_CALLER_INPUT_HANDLING`, `accrueSensorDrift`,
`recalibrateSensor`, `POWER_LOAD_SHEDDING_MODE` (imported, behavior unverified here).

## Replay / year-boundary assertions (source-derived, not executed)

- Burst/winterization event stamps, per-event fire stamps, per-spill `onceKey` and
  completion guards prevent double debit/gain under retries/replay — by code reading.
- Day-365 rollover: no reset of field water, moisture, burst/overdue debt, right expiry,
  condition, drought legacy or damaged output found in traced seams — by code reading.

## Run identity

Seeds 1/2/3, `standard`, full observability, herd detail, baseline, standard,
pragmatist, 365 days (730 carryover), `realism_v1` zone/grid drift. No probe run.

## Explicitly unverified

- Runtime success of any dispatcher path; magnitude economics beyond source bounds;
  contamination writers; pivot fire spread; spill containment/cleanup writers; paired
  pump gating end-to-end; full outlet/override parity; drift/recalibration Night wiring.
