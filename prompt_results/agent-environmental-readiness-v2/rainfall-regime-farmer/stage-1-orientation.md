# Stage 1 — Orientation

**Verdict: EXPOSED, REACHABLE, FUNCTIONAL (with one misleading readout).** `get_climate`, `get_field_status` and forecast reads all return live, state-derived data.

- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:1794-1820`) returns `state.climate.regime`, bounded history and catalog definition. The regime is real from year zero: `createClimateSystem` (`src/farmbench/engine/weather.ts:1065-1101`) calls `advanceClimateState` (`:1011-1055`), which draws a catalog-backed regime through `climateRegimeForYear` (`:837-861`). **Source-verified.**
- `get_field_status` (`src/farmbench/tools/registry/observability.ts:435-`) surfaces the field view built in `src/farmbench/engine/observe-views.ts:1630-1900`, including `soilTexture`, `fieldCapacityMm`, `wiltingPointMm` (`:1846-1848`), `seasonPrecipMm` and a cumulative `amesAnchorGapMm` (`:1836-1844`).
- Weather baseline comes from `weatherForRunDay` (`:1586-1623`) → `dailyWeather` (`:319-404`), with `AMES_ANCHOR.solarMjPerM2PerDay` applied at `:314`.
- **Defect (source-verified):** `get_climate`'s description still says it "Returns an empty regime when the run is still in neutral year zero" (`advanced-systems.ts:1800`), contradicting the live behavior at `weather.ts:1011-1029`. An agent may discount a live regime signal.
- **Defect (source-verified):** the weather view's `amesAnchorGapMm` (`observe-views.ts:1472-1475`) is computed from `todayWeather.precipMm`, not a season accumulator. See [stage 3](stage-3-realized-rain-versus-anchor.md).

Design intent: `lat.md/weather.md#Climate regimes` and `lat.md/weather.md#Daily weather`.
