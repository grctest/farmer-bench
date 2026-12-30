# 8. Winter, cold and storm exposure

## Evidence matrix

| Mechanic | Source symbol | Evidence | Result |
|---|---|---|---|
| Cold raises heating demand | `greenhouseEnergyFactorForDay` (`greenhouse-climate.ts:301`) | heat: `1 + min(1, max(0, setpoint − outsideMean)/10)`; vent: `1 + min(1, max(0, outside − setpoint)/20)` | pass |
| Night bill uses the factor | `advanceGreenhouseNight` (`:549-557`) | `round(CLIMATE_ENERGY_CENTS[mode] × factor)` | pass |
| Winter is not summer | factor is drawn from the day's actual `dailyWeather` min/max; no seasonal constant | pass |
| Frost buffer | `frostBufferC` (`protected-cultivation.ts:117`) → `agronomy.ts:1908,2171` | `4 × coverShare × conditionFactor` | pass |
| Heater failure freezes | none — `inside` is discarded for the kill path | **gap F-04** |
| Storm damage reaches protected structures | `events.ts:1189` → `applyStructureWeatherDamage` with empty targets and no `fieldId` → every `state.structures` row, incl. `PROTECTED-*`; damage = severity × `MAX_STORM_STRUCTURE_DAMAGE_PCT` (40) | pass |
| Damage written through one authority | `applyStructureConditionWrite` stamps `fullResaleValueCents` and condition-scaled `resaleValueCents` | pass |
| Storm difference observable | `stormDamagePct`, `lastStormDamageDay`, `cause` on the structure; `observe-views.ts` structure slice | pass |
| Condition propagates to field | `syncProtectedStructureConditions` runs at the top of `advanceGreenhouseNight` | pass |
| Failed cover stops the loop | `protectedStructureConditionFactor <= 0` (≤20 %) → `PROTECTED_STRUCTURE_FAILED` notice, loop skipped, alert raised | pass |
| Flood exposure | `applyFloodAssetExposure` at Night (`events.ts` night branch) hits `state.structures`; `protectAssetsFromFlood` via `registry/infrastructure.ts:1017`; `COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5` for cold stores | pass |
| Recovery | construct + repair path (see stage 7); `sell_structure` + rebuild also clears | pass with F-03 friction |

## Result

**Partially functional** (source-verified).
