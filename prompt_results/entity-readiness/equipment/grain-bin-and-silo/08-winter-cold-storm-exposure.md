# Stage 8 — Winter, cold and storm exposure

**Stage verdict: Fully functional.** Storm damage reaches structure condition/resale and `stormDamagePct`; flood protection is a reachable paid tool; Night heating is evaluated from persisted lot temperature with a 25 C provisional fallback and emits a specific notice with a real bushel loss. Cold air changes the aeration equilibrium.

Persona: seed `gb-audit-2026` (analysis lens), standard ruleset, opening state, 365-day horizon. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Storm damage reduces condition and raises `stormDamagePct` | `infrastructure-assets.ts#applyStructureWeatherDamage:1307-1365` | source-verified |
| Storm caller from events | `engine/events.ts:25, 1189` | source-verified |
| `protectAssetsFromFlood` reachable via `protect_flood_assets` | `infrastructure-assets.ts:1670-1735`; `tools/registry/infrastructure.ts:845-947` | source-verified |
| Flood exposure consumes protection once per event | `infrastructure-assets.ts#applyFloodAssetExposure:1742-...` | source-verified |
| Night heating from persisted temperature/moisture/hours | `market-system.ts:654-699` | source-verified |
| 25 C provisional fallback is labelled in observation | `observability.ts#PROVISIONAL_WARM_GRAIN_TEMP_C:232`, `:284, 382`; `market-system.ts#PROVISIONAL_GRAIN_TEMPERATURE_C:1001` | source-verified |
| Cold air shifts aeration equilibrium | `drying.ts#aerationEquilibriumMoisturePct:1191-1206`; `storage-logistics.ts#storageAirForDay:282-316` | source-verified |
| Heating notice code `SILO_HEATING` with `enablingTool: manage_storage` | `market-system.ts:690-699` | source-verified |

## Complete trace

- **Exposed.** `protect_flood_assets` (`infrastructure.ts:845-947`), `get_winterisation_status` (`:593-651`), `manage_storage aerate`/`move`/`repair_structure` are provider-visible (source-verified).
- **Reachable.** `protect_flood_assets` requires an active/forecast flood or explicit sandbag payment (`infrastructure.ts:892-911`); `repair_structure` reachable per stage 7 (source-verified).
- **Executed.** `applyStructureWeatherDamage` recomputes resale via `applyStructureConditionWrite` and accumulates `stormDamagePct`; asset variant damages `conditionPct` (`infrastructure-assets.ts:1335-1400`). `protect_flood_assets` stamps `floodProtected` through `protectAssetsFromFlood` (`infrastructure.ts:938`) — source-verified.
- **Effective.** Heating: `siloHeatingRisk(moisture, lot.grainTemperatureC ?? 25, hours)` → `SILO_HEATING_LOSS_RATE_PER_DAY = 0.002` bushel loss, value haircut and grade aging (`market-system.ts:654-710`) (source-verified). Aeration equilibrium `4 + RH*0.18 + (20 - airTemp)*0.02` changes with cold air (source-derived arithmetic).
- **Observable and recoverable.** `SILO_HEATING` notice carries `realizedLossCents` and `enablingTool: manage_storage` (`market-system.ts:690-699`); storm/flood visible in `get_structure_status` (`infrastructure.ts:475-500`) and asset watch (`observe.ts#AssetWatchView`) — source-verified. Recovery: aerate, move, repair, protect (all registered).
- **Settled and durable.** Heating loss posted via `postMarketRealizedLoss(...,'heating',...)` (`market-system.ts:763-769`); flood protection stamps persist with year/day (`infrastructure-assets.ts:1685-1715`) until one exposure night clears them — source-verified.
- **Repeatable and economical.** Heating gate re-evaluated each Night from persisted clock/hours; protection horizon bounded by day/year stamps. Economics not probed.

## Resolved since prior audit

- **GB-HEAT-TEMP (Medium, historical) resolved.** Night heating now reads `lot.grainTemperatureC` when the lot has a probe reading (`market-system.ts:659`) and `performBinEntry` persists that reading from weather air at entry (`bin-entry.ts:222-241`); 25 C is only the documented provisional fallback (`market-system.ts:1001`, `observability.ts:232`). Do not re-report as open.
- The "flood protection is a dormant constant" claim is resolved: `protectAssetsFromFlood` has the live tool caller at `infrastructure.ts:938`.

Back to the [index](README.md).
