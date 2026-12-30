# Gate 4 — Propagating

**Required proof**: real callers reach fields, livestock, crops, water, power loads, automation rules, neighbours and shared capacity.

**Verdict**: Partially functional (source-verified).

## Verified propagation paths

| Source mutation | Caller chain | Reaches |
|---|---|---|
| Failed drainage asset (`ditch`/`culvert`/`lane`/`entrance`) | `applyInfrastructureServiceDerates` → `field.drainage.assetServiceFactor` → `effectiveDrainageCoefficientMmPerDay` → `dailyTileDrainageMm` | field soil water, waterlogging factor, yield |
| Same | `infrastructureBlocksField` / `infrastructureFieldGate` → `scheduler/index.ts` activation & resume gates | field work orders (plough/plant/spray/harvest/irrigate) |
| Failed `pump`/`well` | `waterSystemStatus` → `livestock-tick.ts` stock-water notice; `assertIrrigationOrderGates` → order refusal | livestock water, irrigation orders |
| Failed `pump`/`well` on an active order | `applyPumpDependentOrderExposure` → `PUMP_DEPENDENT_ORDER_BLOCKED` notice | work-order observation |
| Failed `generator` or worn transfer switch | `generatorInfrastructureFactor` → `generatorUsable` → `powerAvailable` / `derivePowerAvailabilityFactor` | automation rules, `farm-security`, `herd-work`, `livestock`, `scoring` `uptimeConditionAdjustment`, protected structures |
| `report_grid_outage` | `powerAvailable` false → `runNightAutomations` skips effects with `power_unavailable`; `POWER_LOAD_SHEDDING_MODE='skip_all'` | all installed automation, greenhouse/security gates |
| Failed `fence`/`gate` | `theftExposureFactor` → `theftNight` | theft loss only — **not** livestock escape/predation (F1) |
| `setDrainageBlocked` | `effectiveDrainageCoefficientMmPerDay`, `stormTileBlowoutProbability` | tile drainage, blowout risk |
| Newly failed drainage | `stampDrainageRunoff` → `floodRunoffExposureBonusPct` | extra flood damage on the same field (events only) |
| Sensor drift | `moistureNoiseMultiplier` → `sensorIrrigationAdvice` → `schedule_irrigation`/`irrigate_field` -> `crop-zone-commit` applies `effectData.mm` | field soil water; also `observe-views` water desk advice |
| Sensor coverage | `sensorNoiseMultiplier` / `weatherSensorMultiplier` / `marketSensorMultiplier` | scouting, weather and market observation noise |
| Energy site | `field.energyUse` blocks crops (`createField...` gates read it) | field use; structure and payable; **not** power (F2) |
| Automation asset | `applyAutomationEffect` | herd feed/milk, scraper, ventilation, irrigation tuning, grain drying, egg collection |
| `retireDiversifiedEnterprise` | removes site/structure/field use | field re-use and NAV |

## Propagation not present

- **Neighbours / water bodies / shared crew**: `OFF_FARM_SPREAD_SCOPE = 'farm_only'`; `offFarmSpreadPolicy()` is documentation-only and explicitly scopes out `neighbours`, `water_bodies`, `shared_crew`.
- **Energy shortfall → automation stop**: no link (F2).
- **Drainage failure → neighbour complaint**: the only neighbour complaint path is `fieldWaterSetbackCheck` repeat breaches in `field-work-irrigation-gates.ts`, which is irrigation setbacks, not drainage runoff.
- **Fence failure → predation**: absent (F1).

## Annual maintenance / labour propagation

- `chargeAutomationAnnualMaintenance` posts `utilities`/`cash` with per-asset year stamp; `chargeAutomationLabourNight` charges residual labour from `automationLabourHoursForState`.
- `automationLabourHoursForState` publishes saved/required hours for capacity and observation.

## Evidence

Source-verified. No runtime probe.
