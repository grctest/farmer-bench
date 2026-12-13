# Verification

## Run identity

Seed 1 (repeats 2, 3); ruleset `standard`; standard diversified farm;
observability `full`; livestock detail `herd`; perturbation `baseline`;
difficulty `standard`; stance `pragmatist`; 365 days (730 for year-boundary
claims). **Runtime not re-probed.**

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| Infrastructure asset kinds and tools exist | pass | `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`; `tools/registry/infrastructure.ts` |
| Night failure seeds from run seed | pass | `infrastructure-assets.ts:3217+`; `automation.ts:507` |
| Failed access/drainage blocks field work | pass | `infrastructureBlocksField`; `infrastructureFieldGate` |
| Drainage failure derates tile drainage | pass | `drainageAssetServiceFactor`; `tile-drainage.ts` |
| Pump failure blocks dependent orders | pass | `pumpDependentOrdersGate` |
| Runoff stamps persist and spread | pass | `stampDrainageRunoff`; `drainageRunoffStampsFor` |
| Predation consumes fence/gate failure | **fail** | F1 |
| Predation event cap keeps the mechanic alive | **fail** | F2 |
| Night predation uses post-decay hygiene | **fail** | F3 |
| Sensor drift accrues nightly | pass | `advanceSensorDriftNight` |
| Sensor recalibration is reachable | **fail** | F4 |
| `automationLoadWithinBackup` delegates to `powerAvailable` | pass | `automation-assets.ts:296-298` |
| One automation load implementation | pass | `automation-assets.ts:284-286` |
| Generator/outage path bounded | pass | `power-system.ts#advancePowerNight` |
| Energy settlement once-keyed | pass | `diversified-enterprises.ts` |

## Authorized probes

None.

## Replay and year-boundary assertions

Source persistence and once-key design are asserted. Not executed: a 730-day
infrastructure cycle, a predation cap replay, or an outage/energy year boundary.
Recommended before ranking.

## Non-re-probed statements

All runtime behavior is **not re-probed**. No tests, lint, typecheck,
`lat check`, full checks or providers were run.

## Queries used

`INFRASTRUCTURE_ASSET_KINDS|advanceInfrastructureNight|infrastructureBlocksField|infrastructureFieldGate`,
`drainageAssetServiceFactor|drainageRunoffStampsFor|setDrainageBlocked|controlledDrainageRetention`,
`pumpDependentOrdersGate`, `predationRisk|MAX_PREDATION_EVENTS|advancePredationNight`,
`perimeter_fence|failedInfrastructureKinds|infrastructureKindFactor`,
`automationLoadWithinBackup|automationLoadKw|installedAutomationLoadKw|powerAvailable`,
`advanceSensorDriftNight|recalibrateSensor|sensorRecalibrationAction|recalibrate_sensor`,
`generatorUsable|lowGeneratorReserveAlert|POWER_LOAD_SHEDDING_MODE`.
