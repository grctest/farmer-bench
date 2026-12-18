# Stage 8: Winter, cold and storm exposure

**Stage verdict: Not functional** — **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | FAIL | No dryer-specific storm/flood action; `protect_flood_assets` targets machines/structures/infrastructure assets. |
| Reachable | FAIL | `state.dryer` is not in the target set of weather/flood helpers. |
| Executed | FAIL | `applyStructureWeatherDamage`/`protectAssetsFromFlood` never write the dryer. |
| Effective | FAIL | No cold-start or storm derating of drying capacity in a reachable run. |
| Observable and recoverable | FAIL | No freeze/storm dryer notice or recovery action. |
| Settled and durable | PARTIAL | Dryer condition fields validated on injection; no weather-driven write-down posts to NAV. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; winter batch uses the same math as summer (no seasonal coupling). |

## Complete trace

- **Public tool/action + schema.** `protect_flood_assets` (`infrastructure.ts#855-938`) calls `protectAssetsFromFlood` with validated asset ids; its schema admits field/machine/structure/infrastructure ids, not a dryer id. `report_grid_outage`/`get_power_status` exist for power, not dryer cold. `lay_up_machine` (`machinery-logistics.ts`) is provider-visible with explicit codes (resolved COMMON-08) but only targets `state.machinery.machines`.
- **Handler / engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (1307-1447) maps `input.structureIds`/`structureIds` onto `state.structures` (1335-1365) and `input.assetIds` onto `state.extendedSystems.infrastructure.assets` (1366-1412); `state.dryer` is absent from both. `src/farmbench/engine/events.ts#createEventSystem` line 1189 calls it with real event severity. `#protectAssetsFromFlood` (1670-1735) maps machines (1684-1694), structures (1695-1705) and infrastructure assets (1706-1716) — no dryer. `#applyFloodAssetExposure` (1742+) likewise. `dryerServiceAdjustedBatch` (2492-2598) has condition/fuel derating but no caller.
- **Weather into drying math.** `drying.ts#aerationEquilibriumMoisturePct` (1191-1206) consumes air temperature/humidity and `mycotoxinRiskIndex` (1330-1374) consumes grain temperature; both are live via `get_storage_status`/`aerate`/Night risk stamping. So *weather changes drying difficulty* in the estimate/aeration layer. But there is no seasonal coupling of the dryer asset itself: a winter batch uses the same `planDryerBatch` and calibrated rate as a summer batch, gated only by ambient-derived equilibrium.
- **Cold-start authorities.** `machinery.ts#COLD_START_UPSET_PCT`/`#COLD_WEAR_MULTIPLIER` (newly exported, per prompt note) and `coldStartFailureRisk`/`machineGrounded` apply to machines in `machinery-system.ts`, not to `state.dryer`. `state.dryer.airTemperatureC` is a static setting, not weather-driven.
- **Scheduler/Night caller.** `runNightAutomations` runs `autoGrainDrying` regardless of season; it checks service/fuel/cash only (automation-effects.ts#785-906), never weather or cold.
- **Observation / alert.** No dryer storm/freeze notice; `STRUCTURE_STORM_DAMAGE`/`FLOOD_ASSET_DAMAGE`/`INFRASTRUCTURE_FAILED` notices map to structure/infrastructure tools (`observe-alerts.ts#4446-4448`), none of which can act on a dryer.
- **Evidence class:** source-verified.

## Entity-specific checks

- Ambient temp/humidity reach equilibrium/estimate? **Yes** (weather layer).
- Storm/flood damage and protection reach dryer site? **No.**
- Freeze/storm observable with recoverable path? **No.**
- Winter batch not silently treated as summer? **Partial** — difficulty changes via equilibrium; asset capacity/condition does not.
- Exposed unprotected dryer loses condition? **No.**

## Findings

- **GD-WEATHER — Medium** — storm/flood exposure and protection bypass the dryer; derating helper dead.
- **GD-06 / GD-CTRL — High** — no dryer asset to expose or protect; controller runs any season unchanged.

Back to the [pack index](../README.md).
