# Verification - infrastructure and automation

## Source-derived checks (performed)

- `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` has 13 kinds (ditch,
  culvert, lane, field_entrance, fence, gate, barn, silo, grain_bin, well, pump,
  generator, flower_cooler); `MAX_INFRASTRUCTURE_ASSETS = 100`.
- `automation-profiles.ts#AUTOMATION_ASSET_KINDS` has nine kinds including
  `grain_dryer_controller` and `generator_auto_transfer`.
- `infrastructure-service.ts#infrastructureOverdueDays` uses absolute days and
  last-inspection stamps; `infrastructureFieldGate` and
  `infrastructureFailureCode` exist.
- `power-system.ts`: `generatorUsable`, `generatorInfrastructureFactor`,
  `installedAutomationLoadKw`, `powerAvailable`, `derivePowerAvailabilityFactor`,
  `MAX_OUTAGE_DAYS = 30`, `GENERATOR_FAILED_CONDITION_PCT = 20`.
- `sensor-irrigation.ts`: `SENSOR_DRIFT_ACCRUAL_PER_DAY`, `accrueSensorDrift`,
  `recalibrateSensor`.
- `shop.ts#maintenanceDue`: year-blind overdue comparison (F-14-02).

## Positive/negative scenarios (source-derived)

- N: pump failed -> dependent orders blocked. P: repair -> unblocked.
- N: generator failed (condition <= 20) -> backup disabled; P: repair -> enabled.
- N: drifted sensor -> wrong advice; P: recalibrate -> error shrinks.
- N: drip irrigation blocked -> runoff stamps; P: clear outlet -> stamps stop.

## Replay / year-boundary assertions

- `advanceInfrastructureNight` skips assets already inspected this crop year;
  overdue arithmetic uses absolute days; energy settlement and decommission are once-keyed.

## Explicit non-re-probed statement

Runtime not re-probed; no probe authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified.
