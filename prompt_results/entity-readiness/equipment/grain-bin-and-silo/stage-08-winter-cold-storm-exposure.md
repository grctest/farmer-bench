# Stage 8 - Winter, cold and storm exposure

Verdict: **Fully functional** (source-verified; GB-02 affects the heating temperature input).

## Claim under test

Silo heating occurs above 20% moisture and 20 C for more than 24 hours; structures take storm damage; floods threaten the site; `siloHeatingRisk` is evaluated at Night from persisted moisture/temperature/duration; `applyStructureWeatherDamage` reduces condition and raises `stormDamagePct`; `protectAssetsFromFlood` is reachable, not dormant; a cold snap changes aeration equilibrium; heating/flood events are observable with specific codes; the agent has a recovery path before condemnation.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Heating gate | `siloHeatingRisk` (storage-logistics.ts 1050-1078) + `SILO_HEATING_GRAIN_THRESHOLDS` 1030-1035 (20 / 20 / 24); oilseed 15/15/12; Night caller `market-system.ts` 680-710 with a real loss and `SILO_HEATING` notice | source-verified |
| Storm damage | `applyStructureWeatherDamage` (`infrastructure-assets.ts`, live caller `events.ts` 1190-1204) reduces condition, accumulates `stormDamagePct`, emits `STRUCTURE_STORM_DAMAGE` | source-verified |
| Flood protection | `protectAssetsFromFlood` 1680-1745; reachable through `protect_flood_assets` (`registry/infrastructure.ts` 818+, call at 895) | source-verified |
| Aeration equilibrium | `aerationEquilibriumMoisturePct` (drying.ts 1193+) from air temperature/humidity; `aerate` persists it via `withAerationMetadata` | source-verified |
| Observability | `SILO_HEATING` -> `manage_storage` (`observe-alerts.ts` 3839); `WET_HOLDING_LIMIT` -> `manage_storage` (3837); structure storm notice; StorageObservation `riskSummary` | source-verified |
| Recovery | `aerate`, `move`, `repair_structure`/`repair_infrastructure_asset`, `protect_flood_assets` | source-verified |

## Notes

- The heating gate reads persisted lot moisture and wet-holding hours; only the temperature falls back to the 25 C assumption when the lot has no recorded temperature (GB-02).
- Flood protection is a paid, dated mitigation on the machine/structure/asset records, not a constant.
- No runtime weather event was probed.
