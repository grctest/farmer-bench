# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional** (wear and damage are live; the failure threshold disagreement is FS-WATER-THRESHOLD carried into Stage 8).

## Public tool / action and schema

- `repair_structure` (`src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`, order 46.5, `M/A/E`, provider-visible schema with `structureId`/`structure_id`/`conditionGain`) is the service action for both utilities.
- `manage_water_ops action:'trough'|'heater'` mitigates freeze; `protect_assets` / `manage_infrastructure` (`src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`) reaches `protectAssetsFromFlood`.
- No dedicated `service_fuel_tank`/`service_water_system` tool exists; service is the generic structure repair path (prerequisite caveat FS-REPAIR-PREREQUISITE in Stage 7).

## Handler → engine mutation → persisted state

- Monthly wear: `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` applies −0.5 condition every 30th day to every structure, using `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` so resale recomputes from one basis; this reaches both utilities.
- Event damage: `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` reduces `structure.condition` and stamps `stormDamagePct`/`lastStormDamageDay`/`cause`; `#applyFloodAssetExposure` reduces condition for exposed assets and clears protection after one exposure night. Live callers in `src/farmbench/engine/events.ts` (~1189–1222).
- Pump failure: `waterSystemStatus` reads failed pump assets from `state.extendedSystems.infrastructure.assets` and `infrastructureKindFactor(state,'pump')`; a failed pump stops stock water (Stage 2). Infrastructure failures are rolled by `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`.
- Condition writes are single-authority: `applyStructureConditionWrite` stamps `fullResaleValueCents`, so a written-down asset cannot mint NAV on repair.

## Scheduler / Night caller

`src/farmbench/engine/finance-system.ts#createFinanceSystem` runs the structure-wear pass in the fixed Night order; `src/farmbench/engine/tick.ts#runTick` runs `events` before `finance`; `src/farmbench/engine/labor-system.ts` runs `advanceWaterOpsNight`.

## Observation / alert / ledger / NAV

Storm/flood damage notices are emitted by the event and infrastructure paths; `FUEL_RESERVE_LOW` and `STOCK_WATER_*` notices disclose operational failure. Condition write-down flows into `src/farmbench/engine/scoring.ts#structureWriteDownCents` when a `fullResaleValueCents` basis is stamped. Priced leak settlement uses `src/farmbench/engine/fuel-pricing.ts#postFuelTankLeakCostOnce` (850¢/L containment + 1,200¢/L cleanup, once per tank/year/day) when a low-condition tank leaks.

## Exact source symbol

`src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` · `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`/`#applyFloodAssetExposure`/`#advanceInfrastructureNight` · `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` · `src/farmbench/engine/water-operations.ts#waterSystemStatus`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Condition decays from use/weather through live callers | source-verified | `#structuresWearNight`, `#applyStructureWeatherDamage` | Pass |
| Storm/flood damage reaches both utilities | source-verified | `events.ts` callers, no structureIds filter | Pass |
| Failed pump stops stock water | source-verified | `waterSystemStatus` → `herdHasTickReserves` | Pass |
| Service action reachable with cost and delay | source-verified | `repair_structure` requires a completed construct work order (delay) and a priced gain | Pass (prereq caveat FS-REPAIR-PREREQUISITE) |
| Failed utility observable with a specific code | source-verified | `WATER_SYSTEM_FAILED`/`STOCK_WATER_PUMP_FAILED` notices; not in `manage_water_ops status` | Pass (observation drift FS-WATER-OBSERVABILITY) |

Back to the [pack index](README.md).
