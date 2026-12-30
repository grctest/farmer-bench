# Stage 04 — Weather and thermal conditions (good and bad)

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | Daily temperature + relative humidity reach the ration model | source-verified | `weather.ts#dailyWeather`; `weather.ts#relativeHumidityForDay` | Pass |
| Executed | `heatIntakeFactor` slides from 32 °C (0.95) to 38 °C (0.7), compounds humidity, ventilation, density and water | source-verified | `livestock-ration.ts#heatIntakeFactor` | Pass |
| Executed | `heatFactorForHerd` consumes humidity from `weatherForRunDay`, adds shelter/shorn relief | source-verified | `livestock-ration.ts#heatFactorForHerd` | Pass |
| Executed | `herdDiscipline` applies the heat factor to `gainMultiplier` on every tick (no management seam still applies) | source-verified | `livestock-husbandry.ts#herdDiscipline`; `livestock-tick.ts#finalizeHerdTick` | Pass |
| Executed | Heat mortality lag via `thermalReserveForHerd` + `thermalLoadMultiplier` | source-verified | `livestock-tick.ts#thermalReserveForHerd`; `advanceHerdForTick` | Pass |
| Executed | `heatStressIndex` (THI), `heatDanger` and `thermalThreshold` are derived in observation | source-verified | `observe-views.ts#herdClimateProjection` | Pass |
| Observable | Feedlot heat-window alert for a forecast ≥35 °C within 5 days, in both observation and domain alerts | source-verified | `observe-alerts.ts:2046-2075`; `observe-alerts.ts:3549-3585` | Pass |
| Effective | Hot spell cuts gain via `gainMultiplier` → final `avgWeightKg` (lower carcass weight and grade) | source-verified | `finalizeHerdTick`; `beefCarcassGrade` weight ladder | Pass |
| Effective | Water shortfall during heat reduces `waterSufficiency` and raises mortality | source-verified | `livestock.ts#updateLivestock`; `heatIntakeFactor({ waterAvailable })` | Pass |
| Observable | Pre-purchase thermal/facility forecast for the pen (THI/pen condition) | source-verified | weather forecast exists; no pen preview | Partial (see FL-04) |
| Effective | Mud/cold pen penalty on gain (voluntary weather-driven pen condition) | source-verified | `penConditionGainFactor` requires predation seam | **Fail — FL-05** |

## Trace

- `advanceHerdForTick` resolves one regime-aware `runWx` via
  `weatherForRunDay(seed, climate, yearIndex, day)`.
- `herdDiscipline` reads `tMaxC` and `relativeHumidityPct`, calls
  `heatFactorForHerd({ speciesId, tMaxC, relativeHumidityPct, airflowHours,
  densityRatio, waterAvailable, shelterKind, shorn })` → `heatIntakeFactor`.
- `heatFactor` starts `gainMultiplier` and `yieldMultiplier`; `discipline`
  feeds `effectiveDiscipline.gainMultiplier` (with `thermalFactor`) and
  `mortalityRate` (`thermalLoadMultiplier`).
- `finalizeHerdTick` computes `gainKg = min(feedGainKg, growthCeiling) *
  discipline.gainMultiplier`; a heatwave therefore cuts final weight.
- Alerts: `domainObservationAlerts` and the herd block project a 5-day forecast
  from the same seeded forecast used by `get_weather_forecast`, and publish a
  `HERD_HEAT_WINDOW`-style event with `manage_livestock action:shelter`.
- Cold: winter bedding/water freeze and `winterRationForHousing` (hay/silage)
  apply; a frozen pen needs `tMinC < 0` and a degraded `beddingConditionPct`
  (see FL-05).

## Verdict

**Fully functional** for heat/THI, humidity, alerting and gain suppression
(source-verified). The cold/mud pen leg is only reachable once the predation
seam is registered (stage 2, FL-05).
