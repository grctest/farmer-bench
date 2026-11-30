# ambient-humidity-aeration-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Weather-derived equilibrium moisture, fan cost, real grade mutation, dryer-fuel accounting and heat-damage docking are live in current source. Four gaps remain (2 Medium, 2 Low): the aeration helper still accepts caller-supplied air, no full-season aeration profitability evidence exists, drying is free without a persisted dryer, and the 24 h fan cap forces multi-call planning. The prior evening-moisture-hint item stays resolved.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: weather-driven aeration moisture

## Design docs read first

`lat.md/crops.md` — Yield, harvest moisture, and drying. `lat.md/weather.md` — Daily weather, air temperature, and humidity. `lat.md/season-workflows.md` — Harvest and post-harvest aeration workflows. `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — drying and aeration tool groups, schema fallbacks. root `README.md`.

## Key source symbols (source-verified)

- drying.ts#aerationEquilibriumMoisturePct (:644), #aeratedMoisturePct (:662), #estimateDrying (:132), #aerateGrainLot (:1234), #heatDamageShare (:1059)
- weather.ts#relativeHumidityForDay (:429), #dailyWeather; drying.ts#MAX_DRYING_AIR_TEMP_C=60 (:1036)
- automation-effects.ts#dryerBatchFuelGallons (:400-452)
- storage-logistics.ts and observe-alerts.ts (weather-linked moisture/alerts)

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Weather Humidity](stage-2-weather-humidity.md) · 3. [Equilibrium](stage-3-equilibrium.md) · 4. [Drying](stage-4-drying.md) · 5. [Heat Damage](stage-5-heat-damage.md) · 6. [Settlement](stage-6-settlement.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 4 (2 Medium, 2 Low); 1 resolved since the prior audit

1. **Medium** — aerateGrainLot still accepts caller-supplied air.
2. **Medium** — No full-season aeration profitability evidence.
3. **Low** — Drying is free without a persisted dryer.
4. **Low** — 24 h fan cap requires multi-call planning.
- **Resolved:** Evening moisture hint.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
