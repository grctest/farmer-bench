# Gate 2 — Immediate and stateful

**Required proof**: the first material effect changes persisted asset condition/failed stamp, field trafficability/drainage, livestock safety, water/power, automation/sensor or liability.

**Verdict**: Functional (source-verified).

## State transitions by asset

| Asset / system | Trigger | First persisted mutation | Exact symbol | Evidence |
|---|---|---|---|---|
| Any infrastructure asset | `inspect_infrastructure_asset` roll or Night roll | `failed=true`, `failedYearIndex`, `failedDay`, `conditionPct -= 15`; `lastInspectedYearIndex` on inspection | `inspectInfrastructureAsset`, `advanceInfrastructureNight` | source-verified |
| Field drainage assets | inspection/Night failure | `field.drainage.assetServiceFactor` and `field.infrastructureServiceFactor` rewritten by `applyInfrastructureServiceDerates` | `applyInfrastructureServiceDerates`, `infrastructureServiceFactor` | source-verified |
| Ditch/culvert/lane/entrance | failure | field work blocked (scheduler reads assets) and `infrastructureFieldGate` names ids | `infrastructureBlocksField`, `infrastructureFieldGate`, `scheduler/index.ts` | source-verified |
| Blocked tile outlet | `manage_water_ops action:block` | `field.drainage.outletBlocked = true`; `effectiveDrainageCoefficientMmPerDay` drops ×0.25 | `setDrainageBlocked`, `effectiveDrainageCoefficientMmPerDay` | source-verified |
| Well / pump | failure | `infrastructureKindFactor` 0 → stock water `supplyL` 0; irrigation order refused | `waterSystemStatus`, `assertIrrigationOrderGates` | source-verified |
| Automation asset | `buy_automation`; use per Night | persisted condition 100 → −1 per night of real work; `useAutomationAsset` | `buyAutomationAsset`, `useAutomationAsset` | source-verified |
| Sensor | `buy_sensor`; `advanceSensorDriftNight` | persisted `drift` and `accuracy`; mirrored `state.sensors`; expiry fields | `advanceSensorDriftNight`, `accrueSensorDrift` | source-verified |
| Power seam | `report_grid_outage` | `power.gridUp=false`, `outageDaysRemaining`, `cause`, fuel persisted | `reportGridOutage` | source-verified |
| Generator switch | outage night | `generator_auto_transfer` condition −1 per carried outage | `wearGeneratorSwitch` | source-verified |
| Energy site | `convert_field_to_energy` | `field.energyUse`, `extendedSystems.diversified.energySites`, structure holder, decommission payable | `convertFieldToEnergy` | source-verified |
| Flood protection | `protect_flood_assets` | `floodProtected` stamps on machines/structures/assets; sandbag cash | `protectAssetsFromFlood` | source-verified |

## Field trafficability / weather coupling

- `infrastructureBlocksField` is checked in scheduler activation/resume paths (`src/farmbench/engine/scheduler/index.ts` around lines 983–987, 1265, 1835, 1913) and in `tools/registry/structures.ts`.
- Tile drainage coefficient multiplies `assetServiceFactor` (`src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`), which feeds daily waterlogging and its yield factor (`drainedWaterloggingFactor`).
- `field.trafficable` is driven by soil water; failed drainage raises waterlogging and therefore affects work windows, but no direct write to `trafficable` exists. This is an indirect, state-derived effect.

## Livestock safety

- `waterSystemStatus` sets `supplyL = 0` when a `pump`/`well` asset has failed; `livestock-tick.ts` posts a stock-water outage notice (`failedPumpAssetIds`, enabling `repair_infrastructure_asset`).
- **No escape safety state**: failed `fence`/`gate` does not change herd/predation state (F1).

## Power / automation

- If any automation asset is installed, Night rules check `powerAvailable(next) && automationLoadWithinBackup(next)` before `applyAutomationEffect`; a `power_unavailable` execution is logged and a `POWER_UNAVAILABLE` notice emitted.
- `installedAutomationLoadKw` sums `AUTOMATION_POWER_KW` for condition > 0; `powerAvailable` requires grid up or a usable generator at sufficient kW.

## Invariants

`assertInfrastructureState` (`src/farmbench/engine/state/invariants.ts` fan-out) validates bounded asset array, unique ids, known kinds, known field ids, condition ranges, due-day range, repair cost, paired inspection/dust dates, and that `failed` carries a failure date. Runoff stamps are bounded, field-valid and non-negative.

## Evidence

Source-verified. No runtime probe.
