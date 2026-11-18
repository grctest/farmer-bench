# 15 — Precision imagery and on-farm decision support

FarmBench models information as a priced, noisy economy — scouting, soil tests, sensors, subscriptions and advice (`lat.md/precision-agronomy.md`, `lat.md/information-programs.md`). What is missing is the **remote/on-farm sensing and analytics layer** that modern precision agriculture relies on: satellite/drone imagery, vegetation indices (NDVI), on-farm weather stations, yield monitors, and the analytics that turn them into prescriptions. The benchmark currently sees fields mostly through soil tests and bounded manual scouting.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/imagery.ts` adds three paid imagery products with seeded noisy vigour/moisture/nitrogen estimates on a dedicated `imagery` RNG stream, bounded advice, real per-zone variable-irrigation effects on zoned fields, stale-reading alerts and invariants. Tools: `order_imagery`, `apply_imagery_prescription`, `get_imagery_status`. See `lat.md/crops.md#Precision imagery and decision support` and `tests/unit/engine/imagery.test.ts`.

Not yet implemented: on-farm weather stations, yield-monitor maps, grid-cell imagery tied to `realism_v1` rasters, and imagery subscription fidelity upgrades. Only noisy estimates are stored; the hidden truth behind a reading is never published.

## What exists today

- Scouting with cost, owner hours, bounded history and `scoutingTruth` — `lat.md/precision-agronomy.md#Scouting`.
- Soil tests with composite sampling, turnaround and IDW interpolation — `lat.md/precision-agronomy.md#Soil testing`.
- Variable-rate prescriptions from management zones — `lat.md/precision-agronomy.md#Variable rate`, `lat.md/engine-support.md#Zones and spatial readers`.
- Sensors and subscriptions that reduce noise on signals — `lat.md/information-programs.md#Sensors and subscriptions`.
- Sensor-guided irrigation with hidden field moisture — `lat.md/land-water.md#Farm utilities` (`sensorIrrigationAdvice`).
- Raster grid truth, zones, LOD and cell kernels in realism runs — `lat.md/spatial-realism.md`, `lat.md/spatial-internals.md`.

Missing: imagery-derived observations (NDVI, canopy temperature), drone flights, on-farm weather micro-stations, yield-monitor maps, and an analytics/prescription service that consumes them.

## The gap

Precision farms increasingly decide from imagery and sensors rather than manual scouting:

- **Satellite/drone imagery** — NDVI/NDRE, canopy cover, thermal stress, and change detection, each with revisit interval, cloud/haze noise, and resolution limits; converted into zone-level vigour and stress estimates.
- **On-farm weather stations** — field-level temperature, humidity, leaf wetness and rainfall that differ from the regional daily weather in `lat.md/weather.md#Daily weather`, improving frost/disease/drydown decisions.
- **Yield monitors and maps** — post-harvest yield maps feeding next-year prescriptions and zone management, closing the loop with `lat.md/precision-agronomy.md#Variable rate`.
- **Prescription analytics** — a decision-support service that turns imagery + soil + weather into a variable-rate or irrigation recommendation, with a subscription cost and a reliability band (`lat.md/information-programs.md#Sensors and subscriptions`).
- **Resolution/LOD trade-offs** — imagery fidelity maps naturally onto the existing `1 → 5 → 10` coarsening ladder and grid warning (`lat.md/spatial-internals.md#Level of detail`).
- **Data freshness and cost** — image dates, cloud cover and paid subscriptions matter, using `lat.md/information-programs.md#Information dating`.

## Why it matters for an AI agent

This is the most "AI-agent-native" farming gap: the agent must decide what data to buy, interpret noisy indirect indicators, and convert them into targeted actions. It tests information value, tool orchestration across observation domains, and spatial reasoning — all central to agentic farming assistance.

## Implementation sketch

1. **Catalog (`lat.md/catalog-domains.md#Water, sensors, and contracts`, `lat.md/catalog-loaders.md`)**: extend `SENSOR_CATALOG`/`SUBSCRIPTION_CATALOG` with imagery products — revisit days, resolution, cloud probability, index bands, and price; add on-farm station profiles.
2. **State seam (`lat.md/state-seams.md#Field and records`, `lat.md/state-seams.md#Manure and advanced systems`)**: optional `imageryState` — latest imagery date per field, image-derived zone indices, station readings, yield maps, and a bounded observation history.
3. **System (`lat.md/weather.md#Field weather`, `lat.md/spatial-internals.md#Cell kernels`)**: add a sensing pass that hides true field stress behind image-derived estimates with error bands, using a dedicated RNG stream and the LOD ladder (`lat.md/spatial-internals.md#Level of detail`); station readings reduce `fieldWeather` uncertainty.
4. **Analytics (`lat.md/precision-agronomy.md#Variable rate`, `lat.md/engine-support.md#Zones and spatial readers`)**: an `imaginedPrescription` service that produces zone recommendations from indices + soil + weather, feeding `applyVariableRatePrescription` and `setVariableIrrigation`, with a reliability score.
5. **Work orders (`lat.md/scheduler.md#Work orders`)**: `fly_drone`, `order_imagery`, `install_weather_station`, `calibrate_yield_monitor`, `apply_prescription`.
6. **Tools (`lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/tool-catalog.md#Field and animals`)**: `get_imagery`, `request_image`, `get_prescription`, `get_field_weather_station`; observations surface index maps and confidence via `buildObservation` (`lat.md/tools.md#Observations`).
7. **Scoring/validity (`lat.md/validity.md#Calibration and performance`, `lat.md/validity-evidence.md#Coverage and methodology`)**: calibrate image-index-to-stress relationships; prove imagery use pays in high-variance seeds and is not free accuracy.

## Accelerators

- `lat.md/spatial-realism.md` and `lat.md/spatial-internals.md` already implement hidden grid truth, zone rollups, LOD warnings and cell kernels — imagery is an *observation layer* over that truth, not new physics.
- `lat.md/information-programs.md#Sensors and subscriptions` already models paid noise reduction and subscription cost — imagery reuses it directly.
- `lat.md/land-water.md#Farm utilities` (`sensorIrrigationAdvice`) is a working example of a bounded, seeded reading that improves with an installed sensor and never publishes hidden truth.
- `lat.md/precision-agronomy.md#Variable rate` already consumes management zones and prescriptions, so analytics output has an immediate actuator.

## Acceptance signals

- An agent that buys/flies imagery and acts on prescriptions outperforms one relying only on regional weather and manual scouting in stressed fields, after paying subscription/flight costs.
- Image noise, cloud cover and revisit limits make timing a decision; perfect information is not available for free.
- Imagery state is optional; runs without it preserve current observation behaviour and hashes.
