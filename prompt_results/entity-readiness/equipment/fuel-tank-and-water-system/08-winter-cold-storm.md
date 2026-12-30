# 8. Winter, cold and storm exposure.

## Scope

Winter is the defining water hazard and storms/floods the defining tank hazard. Verify `waterFreezeFraction` rises from persisted cold so stock water freezes unless `waterSystemStatus` reflects a heated trough or a rotation that avoids refusal, that `protectAssetsFromFlood` is a reachable mitigation for a flooded tank or pump, and that storm damage changes condition. Verify the freeze event is observable and the agent has a recoverable path before livestock lose water or fuel is lost.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| `waterFreezeFraction` rises with cold | `src/farmbench/engine/livestock-reserves.ts:100`: 0 at `>0 C`, 0.25..0.75 between 0 and −5, 0.75 at −5, 1 at −15; heated = 0 | source-verified | Passes. In-process at opening: `0.28` |
| Freeze uses today's weather in the herd tick | `waterAvailabilityForHerd` calls `waterFreezeFraction(tMinC, heated)` with the live day's weather | source-verified | Passes |
| `waterSystemStatus` reflects a heated trough | `stockWaterHeated` reads herd `waterQuality.heated`, heated paddock, `waterOps.heatedTroughs`, and same-day clear stamp | source-verified | Passes |
| Frozen stock water reduces supply/consumption | `waterSystemStatus.supplyL = reserve * (1 - freeze) * service`; `herdSufficiency.waterSufficiency` uses the live availability | source-verified | Passes |
| Stock refuses / loses condition when frozen | `waterSufficiency < 1` lowers the herd tick's water share; `STOCK_WATER_FROZEN` notice fires; `waterAvailabilityForHerd` adds a freeze notice | source-verified | Passes (indirectly through sufficiency/health) |
| Storm damage changes the tank/water condition | `applyStructureWeatherDamage` from `events.ts` for `fire`, `hail`, `derecho`, `blizzard`, `winter_storm` | source-verified | Passes (all structures touched when no filter) |
| Flood mitigation reachable | `protect_flood_assets` (`infrastructure.ts:920`, `M/A/E`) accepts `assetId` (comma list), refuses `NO_FLOOD` unless a flood window is active or `payForSandbags:true` (cost `SANDBAGGING_COST_CENTS`) | source-verified | Passes; stamps `floodProtected` on structures/machines/assets, cleared after one exposure night |
| Flood damages the tank/water | `applyFloodAssetExposure` (events night, open flood incident) damages all unprotected structures, machines and infra assets (up to 15 pts/event) | source-verified | Passes |
| Freeze event observable before loss | Alert reads persisted `herd.waterQuality.frozenFraction`; advisory `nutrition` uses `DEFAULT_ALERT_T_MIN_C=10` | source-verified | **Fails** — stale/static (FTW-06) |
| Recoverable path | `manage_water_ops heater` (3500c), `manage_livestock water thaw` (per-hour), `manage_water_ops trough`, `protect_flood_assets`, `repair_structure` | source-verified | Heater/thaw are reachable; repair path blocked at opening (FTW-03); heater/thaw does not clear a stale trough record (FTW-08) |
| Fuel gelling / cold start | `coldStartFailureRisk` / `COLD_START_UPSET_PCT`; summer diesel risk 0.25, winter 0 | source-verified | Passes; `winterDiesel` stamp comes from the drawn lot, not the caller label |

## End-to-end trace

- **Exposed**: `manage_water_ops` (`trough`, `heater`, `status`), `manage_livestock waterAction=thaw`, `protect_flood_assets`, `refuel` (winter grade).
- **Reachable**: `manage_water_ops` always in `M/A/E`; `protect_flood_assets` requires an active flood or paying for sandbags; `manage_livestock` requires a herd.
- **Executed**: Night weather drives a freeze; the herd tick consumes `waterAvailability`; the event system applies storm damage; an open flood applies exposure at Night; protection stamps clear after exposure.
- **Effective**: freeze reduces drinkable water, sufficiency and yield; storm/flood reduce condition/resale; the tank leak price rises with damage.
- **Observable**: `STOCK_WATER_FROZEN`, `WATER_SYSTEM_FAILED`, `STOCK_WATER_PUMP_FAILED`, `FUEL_TANK_LEAK`, `STRUCTURE_STORM_DAMAGE` notices; but the freeze status readout is stale (FTW-06).
- **Settled**: heater 3500c, thaw per-hour, sandbagging once per call; storm damage is a NAV write-down only.
- **Repeatable**: freeze/thaw cycles are weather-driven; protection is consumed per event; storm damage accumulates.

## Findings

- FTW-06 (Medium), FTW-03 (High), FTW-02 (High), FTW-08 (Medium).

## Status

- Evidence class: `source-verified` + in-process source evaluation
- Runtime probe: not performed
- Outcome: **partially functional** — freeze/storm/flood mechanics exist; observation and recovery paths are degraded.
