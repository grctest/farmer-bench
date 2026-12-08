# Verification — infrastructure and automation

All checks source-derived; runtime not re-probed.

| # | Claim | Check | Result |
|---|---|---|---|
| V1 | Infrastructure kinds are a closed published set | `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts:161`) | Pass (source-verified) |
| V2 | Night failure/inspection is live | `advanceInfrastructureNight` (`:3093`) called from `runNightAutomations` (`automation.ts:501`) | Pass (source-verified) |
| V3 | Failed assets derate persisted field service | `applyInfrastructureServiceDerates` (`infrastructure-service.ts:259`), `drainageAssetServiceFactor` (`:212`) | Pass (source-verified) |
| V4 | Field work is gated by failed access assets | `infrastructureFieldGate` (`:319`), `infrastructureBlocksField` (`infrastructure-assets.ts:1216`) | Pass (source-verified) |
| V5 | Overdue days survive year boundary | `infrastructureOverdueDays` uses `(yearIndex-origin)*365 + day - dueDay` (`:103-115`) | Pass (source-verified) |
| V6 | Pump/well failure blocks irrigation and stock water | `pumpDependentOrdersGate` (`:2587`) → `field-work-irrigation-gates.ts:46`, `water-operations.ts:269` | Pass (source-verified) |
| V7 | Drainage runoff persists and is readable | `stampDrainageRunoff` (`:2630`, caller `:3247`), `drainageRunoffStampsFor` (`:2700`) | Pass (source-verified) |
| V8 | Predation consumes fence/gate failure | `predationRisk` (`predation.ts:368-433`) reads no infrastructure state | **Fail** → F14-1 |
| V9 | Night predation prices tonight's decayed hygiene | `:699` uses pre-decay `state` | **Fail** → F14-2 |
| V10 | Backup-load status agrees with actual availability | `automationLoadWithinBackup` (`automation-assets.ts:289`) vs `powerAvailable` (`power-system.ts:215`) | **Fail** → F14-3 |
| V11 | Generator failure disables backup | `generatorInfrastructureFactor` (`power-system.ts:120`), `GENERATOR_FAILED_CONDITION_PCT = 20` (`:108`) | Pass (source-verified) |
| V12 | Sensor drift has a priced recovery | `advanceSensorDriftNight` (`sensor-irrigation.ts:96`), `recalibrateSensor` (`:286`), `SENSOR_RECALIBRATION_COST_CENTS = 3_500` (`:42`) | Pass (source-verified) |
| V13 | Load shedding is one published policy | `POWER_LOAD_SHEDDING_MODE = 'skip_all'` (`power-system.ts:730`) | Pass (source-verified) |

## Year-boundary assertions (source-derived)

- Infrastructure `conditionPct`, `failed`, `dueDay`, `registeredYearIndex`/`lastInspectedYearIndex` are persisted asset fields; rollover does not clear them, and overdue math is absolute.
- `field.drainage.assetServiceFactor` and `field.infrastructureServiceFactor` are re-derived from assets, not reset.
- Predation events, bedding condition and pest count persist on `HerdState.predation`.
- Sensor drift persists on `SensorState.drift` with `lastDriftYearIndex/Day` (`sensor-irrigation.ts:127-128`).

## Replay idempotency

- Sensor drift accrual is stamped once per day and skips when `elapsed <= 0` (`sensor-irrigation.ts:120-122`).
- Pump-exposure notices use a per-field/day id (`infrastructure-assets.ts:2737`).
- Runoff stamps are FIFO-capped (`MAX_DRAINAGE_RUNOFF_STAMPS`, `:2675`).

## Not verified

- Solar/wind/digester generation and decommission settlement (`ENERGY_TECHNOLOGIES`, `settleEnergyContracts`, `buildDigester`, `settleBiogasRevenue`) were not traced end to end.
- Whether `moistureNoiseMultiplier` and `sensorNoiseMultiplier` double-apply on one advice path (probe candidate).
- Per-seed failure draws and predation outcomes.
- No tests, lint, typecheck, `lat check` or providers were run.

## Enhancement pass

Re-verified against current source (all source-verified; runtime not re-probed):

- F14-1: `predationRisk` (`predation.ts:368-434`) reads controls, guardians, disposal, carcass attractant and bedding only; no infrastructure call. `failedInfrastructureKinds` exists (`infrastructure-assets.ts:1203`) and is consumed by housing (`housing.ts:515`), not predation. The opening `perimeter_fence` structure (`scenario.ts:161`) has no other source reference (grep). Confirmed; the fix was improved because `infrastructureKindFactor` ≤ 1 would reduce risk on failure.
- F14-2: decay written at `predation.ts:694`, risk computed at `:699` from the original `herd`/`state`. Confirmed.
- F14-3: `automation-assets.ts:289-293` vs `power-system.ts:132-152,215-224`; Night callers AND both (`automation.ts:519,704,758`); standalone readouts at `operations.ts:766` and `observe-views.ts:1588`. Confirmed, scope corrected (fuel/auto-transfer/transfer condition too).
- F14-4: `automationLoadKw` (`automation-assets.ts:278`) vs `installedAutomationLoadKw` (`power-system.ts:155`); `AUTOMATION_POWER_KW` derived at `automation-profiles.ts:181-190`. Confirmed.
- NEW-01: `MAX_PREDATION_EVENTS = 24` (`predation.ts:114`), skip at `:696-698`, append-only at `:740`; grep over `src/farmbench` finds no pruning of `predation.events`.

Queries used: greps for `predationRisk|advancePredationNight|failedInfrastructureKinds|perimeter_fence|MAX_PREDATION_EVENTS`, `automationLoadWithinBackup|automationLoadKw`, `powerAvailable|installedAutomationLoadKw|generatorUsable|GENERATOR_FAILED_CONDITION_PCT|POWER_LOAD_SHEDDING_MODE|generatorInfrastructureFactor`, `infrastructureOverdueDays|infrastructureKindFactor|drainageAssetServiceFactor|applyInfrastructureServiceDerates|infrastructureFieldGate`, `decommission`, `pestCount`, `structureProvidesService|repair_structure`; reads of `predation.ts:100-129,355-484,655-734,735-846,810-909`, `automation-assets.ts:265-309`, `power-system.ts:100-239`, `automation-profiles.ts:165-190`, `automation.ts:480-539`, `infrastructure-service.ts:95-359`, `infrastructure-assets.ts:1130-1189,2575-2639,3093-3292`, `scoring-nav-helpers.ts:1-90`, `machinery-system.ts:665-704`, `land-auctions.ts` (not needed here), and the report's gate files.

Evidence-class summary: all enhancement-pass claims are source-verified; none are runtime-probed (no probe authorized), committed-artifact or historical. Not re-verified: energy settlement, per-seed failure/predation draws, sensor noise double-application, and two-season termination.
