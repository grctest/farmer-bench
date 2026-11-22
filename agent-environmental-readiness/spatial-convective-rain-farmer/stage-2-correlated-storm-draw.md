# Stage 2 — Correlated storm draw

The persona draws convective cells and expects distance-decayed rain so neighbouring fields flood or dry together. The calibration exists as a **pure, test-only helper**: `convectiveRainCorrelation` is `exp(-d/8.5 km)` with countywide 0.98 temperature/solar floors, but no production code calls it, no storm/cell draw exists, and the live rain generator uses monthly normals with a hard ~12 mm/day ceiling.

## What works

- `SPATIAL_WEATHER_CORRELATION` (`src/farmbench/engine/calibrated-weather.ts:186-190`) pins `convectiveRainDecayKm: 8.5`, `minimumTemperatureCorrelation: 0.98`, `minimumSolarCorrelation: 0.98`. [[lat.md/weather#Field weather]]
- `convectiveRainCorrelation` (`calibrated-weather.ts:193-200`) is a correct, guarded pure function: `r(0) = 1`, `r(8.5) = e^-1`; `spatialCorrelationPasses` (`:203-212`) checks the countywide floors. Both are asserted by `tests/unit/engine/calibrated-weather.test.ts:100-110`.
- `weather.ts:9-13` re-exports `convectiveRainCorrelation`, `PRECIPITATION_GAMMA` and `WET_DRY_MARKOV`, so the calibrated values are reachable to importers; the test uses the alias `wiredConvectiveDecay` (`calibrated-weather.test.ts:29-32,109`).
- The wet climate regime multiplies regional precipitation by 1.45 (`applyClimateRegime`, `weather.ts:624-628`), and climate history/catalog are read by `get_climate` (`tools/registry/advanced-systems.ts#advancedSystemsToolEntries`). [[lat.md/weather#Climate regimes]]

## What is broken or missing for an AI agent

- **F-01 — correlation is dead outside tests.** A repo-wide caller search finds `convectiveRainCorrelation`/`SPATIAL_WEATHER_CORRELATION` only in `calibrated-weather.ts` (definition), the `weather.ts:9-13` re-export, and `tests/unit/engine/calibrated-weather.test.ts:11,21,30,101-109`. `spatialCorrelationPasses` has no caller at all. The 8.5 km scale is "calibrated and reachable" as a constant but **not reachable through any simulation system or tool**. The persona's distance-decay edge is inert.
- **F-02 — no convective cells, and field rain is independent.** There is no cell/storm draw anywhere in `src/` (no caller of a convective or storm-cell function; `distanceKm` occurrences are haul/manure/neighbour distances only). `fieldWeather` sets `precipFactor = 0.8 + 0.4 * uniform(seed,'weather',day,fieldId,1)` (`weather.ts:366`): an independent multiplier per field id. Two nearby fields get uncorrelated rain, so "neighbouring fields flood or dry together" is false by construction. The destination for a correlated draw — `FieldLocation` (`weather.ts:320-323`) — is only used for hail/drift, never rain.
- **F-05 — rain cannot reach flood/dry extremes.** `dailyWeather` (`weather.ts:103-148`) builds `precipMm = normal.precip/daysInMonth * rainIntensity` (`:126`) where `rainIntensity ≤ 4*(0.6+0.4·1)/1.28 ≈ 3.125` (`:92,123-125`), about 12 mm/day at most, ≈14.4 mm after the field factor. `PRECIPITATION_GAMMA`/`gammaPrecipMm` (`calibrated-weather.ts:143-181`) are never called by the generator. The drown gate `soil.saturation >= 0.99` (`agronomy.ts:1058`) reads a texture constant of 0.415–0.51 (`soil.ts:89-130,198`) so it cannot fire from rain. `climateRegimeForYear` returns `'neutral'` at `yearIndex === 0` (`weather.ts:410`) and `advanceClimateState` leaves `regime` undefined all year (`weather.ts:568`), so the wet ×1.45 band is unreachable in the single scored season.
- **No agent action draws or steers a storm.** The 339 tool names in `input-schema-fallbacks.json` include no storm, rain, spatial, flood, or cell tool; `get_weather_forecast` returns a regional point forecast with confidence bands (`tools/registry/observe.ts:412,455-460`) and ignores its advertised `field_id`. There is no enabling tool for a spatial action (see stage 1).

## How to fix

1. Create a seeded convective-cell system on the `weather` stream: for each day draw 0–N storm centroids with radius ≈ `SPATIAL_WEATHER_CORRELATION.convectiveRainDecayKm`; compute per-field rain as `regionalPrecip * sum(cellIntensity * convectiveRainCorrelation(distanceKm))` using the real field positions from stage 1.
2. Replace the independent `fieldWeather` precip multiplier (`weather.ts:366`) with that correlated cell draw; keep an uncorrelated residual only for microclimate. Pass the same cell field to the agronomy tick (`:551-556`), scouting (`scouting.ts:103-113`) and advisories (`field-work.ts:515-525,1473-1483`) so all surfaces agree.
3. Generate wet-day amounts with `gammaPrecipMm` (`calibrated-weather.ts:160-181`) inside `dailyWeather` so extreme cells exist; add a fixed-seed assertion that ≥1 correlated multi-field rain event crosses an agronomic threshold.
4. Allow a one-year scenario to select a non-neutral regime (or apply wet/dry Markov transitions within the year) so the 1.45 wet band is not permanently unreachable.

## Evidence

Source-verified: `calibrated-weather.ts:143-200`; `weather.ts:9-13,92-148,320-323,366,402-410,568,609-652`; `agronomy.ts:1058`; `soil.ts:89-130,198`; `tests/unit/engine/calibrated-weather.test.ts:29-32,100-110`; `tools/registry/observe.ts:412,455-460`; caller greps across `src/` and `tests/`. Refs: [[lat.md/weather#Field weather]], [[lat.md/weather#Daily weather]], [[lat.md/weather#Climate regimes]].
