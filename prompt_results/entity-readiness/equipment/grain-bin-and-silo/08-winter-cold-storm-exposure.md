# Stage 8 — Winter, cold and storm exposure

**Stage verdict: Partially functional — storm, flood protection and heating are live; heating temperature is a fixed 25 °C assumption (F-05), and a failed silo asset has no consequence (F-02).**

## Evidence matrix

| Check | Result | Source | Evidence |
|---|---|---|---|
| `siloHeatingRisk` evaluated at Night from persisted moisture/temperature/hours | yes — inline in `market-system.ts:676-690` | `storage-logistics.ts:1202` | source-verified |
| heating predicate >20 % / >20 °C / >24 h | yes | `:1181-1188` | source-verified |
| heating produces a real bushel loss + value loss | yes — `siloHeatingLossBu` with `SILO_HEATING_LOSS_RATE_PER_DAY = 0.002` | `storage-logistics.ts:1293-1302` | source-verified |
| `SILO_HEATING` notice is observable | yes, carries realized loss and `enablingTool: manage_storage` | `market-system.ts:706-714` | source-verified |
| temperature comes from persisted lot reading | only if a bin-entry atmosphere reading exists; otherwise fixed `PROVISIONAL_GRAIN_TEMPERATURE_C = 25` | `market-system.ts:680`, `:1022` | source-verified (F-05) |
| `applyStructureWeatherDamage` reduces condition and raises `stormDamagePct` | yes — storm events target all structures + assets | `infrastructure-assets.ts:1495-1600`; `events.ts:1189` | source-verified |
| flood exposure reduces structures/assets | yes — `applyFloodAssetExposure` at Night | `infrastructure-assets.ts:2057-2120`; `events.ts:1212` | source-verified |
| `protectAssetsFromFlood` reachable | yes — `protect_flood_assets` tool (`infrastructure.ts:925`), comma-separated `assetId` + `payForSandbags` | `infrastructure.ts:933-1025` | source-verified |
| cold snap changes aeration equilibrium | yes — equilibrium reads `weatherForStateRead` day air (phase-aware) | `drying.ts:1278`, `:2432` | source-verified |
| flood/heating/storm notice has a code | yes (`SILO_HEATING`, `STORAGE_ENTRY_REFUSED`, storm damage notice) | `observe-alerts.ts:5606-5611` | source-verified |
| recovery path exists (aerate, move, repair, protect) | yes | tools `manage_storage`, `repair_infrastructure_asset`, `protect_flood_assets` | source-verified |

## Trace

| Link | Symbol |
|---|---|
| Public tools | `manage_storage` (`aerate`, `move`), `protect_flood_assets`, `repair_*` |
| Handler | `aerateStorage`, `moveStorageLot`, `protect_flood_assets` |
| Engine | `siloHeatingRisk`, `siloHeatingLossBu`, `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `protectAssetsFromFlood` |
| Night caller | `market-system.ts` heating/shrink; `events.ts` storm/flood; `automation.ts` infrastructure night |
| Persisted | `grainTemperatureC`, `grainHumidityPct`, `wetHoldingHours`, `condition`, `stormDamagePct`, `floodProtected*` |
| Observation | `storage.riskSummary.heating`, `structures[].stormDamagePct`, `floodProtected`, `AssetWatch` |
| Ledger/NAV | structure condition write re-prices resale for NAV; heating loss reduces lot book value |
| Gaps | F-05 temp fallback; F-02 silo failure inert |

## Notes

- `protect_flood_assets` refuses with `NO_FLOOD` when no flood is active unless
  `payForSandbags: true` (which charges `SANDBAGGING_COST_CENTS`). This is the
  reachable mitigation rather than a dormant constant.
- Flood protection is consumed by one exposure night; it is not a permanent
  immunity.
