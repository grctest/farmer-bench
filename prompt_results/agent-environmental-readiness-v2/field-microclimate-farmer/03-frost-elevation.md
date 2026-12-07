# Stage 3 — Frost and elevation

Do frost-pocket offsets and relative elevation change a field's night temperature and stand risk?

## What works

- `fieldWeather` lowers `tMinC` by the frost-pocket offset and raises/lowers both temperatures with elevation (`src/farmbench/engine/weather.ts:874-889`).
- `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts:136-156`) resolves the profile, gets field weather via `weatherForField`, and derives a frost floor from `frostPocketOffsetForProfile`: `-2.2 + frostExposureC` clamped to `[-5.5, -0.5] °C`. That floor feeds the agronomy tick's soil/thermal settlement, so a low pocket is meaningfully colder for crop stress.
- The agronomy loop passes the field-resolved `tMinC`/`tMaxC` into zone advancement and heat/frost/heat-kill decisions (`src/farmbench/engine/agronomy.ts:2092-2110`, `:1782-1912`).

## What is broken or missing

- **Harvest frost gate ignores field microclimate.** Both harvest callers compute the forecast minimum from the *regional* series: `dailyWeather(context.seed, state.clock.day).tMinC` (`src/farmbench/tools/registry-work-order-harvest.ts:535` and `:876`, with the sugar-beet forward-forecast variant). A field in a -2.6 °C frost pocket sees the same gate as a ridge field. The gate does return `FROST_RISK` with an enabling tool, but the microclimate edge the persona is built around never reaches it.
- **Cell-level thermal profile is opt-in.** In the grid tick, the profile's frost offset is only forwarded to `cellDelta` when `microclimateGridCouplingEnabled` is true (`src/farmbench/engine/spatial/grid-tick.ts:1240-1246`, flag at `run-config.ts:360`). By default, per-cell thermal quality uses the regional field weather plus per-cell noise, not the pocket.
- **Elevation is dropped on the coupled cell path.** `cellDelta` adds only `frostPocketOffsetC` (`spatial/weather-field.ts:228-232`), never `relativeElevationM * 0.01`, while `standardCellWeatherFor` adds both (`:402-414`). Two cell-weather paths interpret the same profile differently.

## Evidence

- `src/farmbench/engine/agronomy-field-weather.ts:136` (`settleFieldWeatherAndSoil`)
- `src/farmbench/engine/weather.ts:767` (`frostPocketOffsetForProfile`)
- `src/farmbench/tools/registry-work-order-harvest.ts:535`, `:876` (regional `tMinC`)
- `src/farmbench/engine/spatial/grid-tick.ts:1240`
- `src/farmbench/engine/spatial/weather-field.ts:228`, `:402`
