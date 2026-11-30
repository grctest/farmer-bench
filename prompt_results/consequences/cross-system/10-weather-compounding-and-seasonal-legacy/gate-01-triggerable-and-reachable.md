# Gate 01 — Triggerable and reachable

Seeded daily draws, event steps, and campaign schedules reach every listed exposure through live engine callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Seeded weather | seed plus day keyed deterministic draw | src/farmbench/engine/weather.ts#dailyWeather |
| Regime shifts | year climate regime advances state | src/farmbench/engine/weather.ts#climateRegimeForYear |
| Campaign schedule | compound steps scheduled by id and day | src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule |
| Active disasters | live steps filtered to current day | src/farmbench/engine/weather-compound-disasters.ts#activeCompoundDisasters |
| Field settlement | microclimate plus soil settled per tick | src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil |
| Validation | daily draws validated before use | src/farmbench/engine/weather.ts#validateDailyWeather |
| State read | run-day weather read from persisted seed | src/farmbench/engine/weather.ts#weatherForRunDay |
| Night caller | agronomy night consumes same weather | src/farmbench/engine/agronomy.ts |
| Campaign catalog | derecho and hail-replant steps defined | src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS |
| Observation read | weather read path shared with alerts | src/farmbench/engine/weather.ts#weatherForStateRead |

Verdict: Pass

Evidence class: source-verified
