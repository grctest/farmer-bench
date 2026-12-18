# Stage 8 — Winter, cold and storm exposure

**Stage verdict: Partially functional** (winter/storm mechanics are live; FS-WATER-THRESHOLD is determinate and the water-status observation gap is Low drift).

## Public tool / action and schema

- `manage_water_ops` (`src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, order 105.1, domain `water`, phase `M/A/E`) exposes `frost`, `trough`, `heater`, `pivot`, `winterise`, `drain`, `block`/`unblock`, `status`; hand-written closed `waterOpsInputSchema` (with `forecast_min_c`/`target_day` admitted per `src/farmbench/tools/input-schema-fallbacks.ts`).
- `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, order 72.8, provider-visible) covers winter lay-up of fuel-burning machines; it is machinery-side, not a utility itself.
- Flood mitigation is `protect_assets` / `manage_infrastructure` → `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` (live caller `src/farmbench/tools/registry/infrastructure.ts` line ~938).

## Handler → engine mutation → persisted state

- `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` rises with cold (1 at ≤ −15 °C, 0.75 at ≤ −5 °C), returns 0 when heated or above 0 °C; `src/farmbench/engine/water-operations.ts#waterSystemStatus` applies it to `supplyL` and `checkStockWater` records `frozenFraction`/`clear` and charges ice-breaking when frozen (3500¢ from `STOCK_WATER_ICE_BREAKING_CENTS`).
- Heater: `#installTroughHeater` posts `repairs` once per herd (cap 16) and stamps `waterQuality.heated`, so freeze risk is mitigated rather than random.
- Storm: `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` reduces `structure.condition` and resale for all exposed structures when `src/farmbench/engine/events.ts` triggers a storm/structure-damage event with no `structureIds` filter (lines ~1180–1202), so `fuel_tank` and `water_system` are hit.
- Flood: `#protectAssetsFromFlood` stamps `floodProtected`/`floodProtectedThroughDay`; `#applyFloodAssetExposure` charges exposed assets once per event id and reduces condition; live night caller in `events.ts` (~1203–1223).
- Cold-start: `src/farmbench/engine/machinery.ts#coldStartFailureRisk` uses `COLD_START_UPSET_PCT = 0.25` for summer fuel in freezing weather; `COLD_WEAR_MULTIPLIER = 4` scales night wear; `#isFreezingSeason` uses observed temperature when present. These are machinery consumers of the same weather, not helpers without callers.

## Scheduler / Night caller

`src/farmbench/engine/labor-system.ts#createLaborSystem` calls `advanceWaterOpsNight` (line ~546); `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` applies freeze nightly; `src/farmbench/engine/events.ts` calls storm/flood damage; `src/farmbench/engine/machinery-system.ts` applies cold exposure through `withRecomputedResale`.

## Observation / alert / ledger / NAV

Freeze is observable via `checkStockWater` result and `STOCK_WATER_FROZEN` / `STOCK_WATER_PUMP_FAILED` / `WATER_SYSTEM_FAILED` notices, plus the general weather outlook; the authoritative `waterSystemStatus` is not in `buildObservation` or `manage_water_ops status` (FS-WATER-OBSERVABILITY, Low). Damage write-down reaches NAV through `scoring.ts#structureWriteDownCents`. Recovery tools: `manage_water_ops heater`, `repair_structure`, `repair_infrastructure_asset`, `protect_assets`.

## Exact source symbol

`src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` · `src/farmbench/engine/water-operations.ts#waterSystemStatus`/`#checkStockWater`/`#installTroughHeater` · `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`/`#protectAssetsFromFlood` · `src/farmbench/engine/events.ts` storm/flood callers.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Freeze rises from persisted cold and stops stock water | source-verified | `#waterFreezeFraction`, `#waterSystemStatus`, `herdHasTickReserves` | Pass |
| Heater/rotation avoidance reachable | source-verified | `#installTroughHeater`, `#checkStockWater` | Pass |
| Flood protection reachable mitigation | source-verified | `infrastructure.ts` → `#protectAssetsFromFlood` | Pass |
| Storm damage changes condition | source-verified | `events.ts` → `#applyStructureWeatherDamage` | Pass |
| Water failure threshold matches shared structure threshold | source-verified | `waterSystemStatus` `condition <= 0` vs `STRUCTURE_FAILED_CONDITION_PCT = 20` | **Fail — FS-WATER-THRESHOLD** |
| Freeze forecast disclosed in observation before event | source-verified | weather outlook only, no `stockWater` block | Partial — FS-WATER-OBSERVABILITY (Low) |

Back to the [pack index](README.md).
