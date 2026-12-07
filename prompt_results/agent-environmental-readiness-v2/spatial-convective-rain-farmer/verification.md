# Verification - spatial-convective-rain farmer

Method: static trace of the public tool surface and engine symbols in the current `src/` tree, plus the non-test `lat.md` docs. No live model provider was invoked and the season was not executed (the run would require the `bash` tool, which this audit is constrained not to use). Each finding cites a file and symbol that can be re-checked by grep/read.

## Re-checkable claims

- Distance decay: `convectiveRainCorrelation` = `exp(-d/8.5)` at `src/farmbench/engine/calibrated-weather.ts:257`; floors asserted in `createClimateSystem` at `src/farmbench/engine/weather.ts:1269`.
- Per-field weather: `fieldWeather` at `weather.ts:843`; per-cell live path at `src/farmbench/engine/spatial/grid-tick.ts:686`.
- Dead alternate path: `standardCellWeatherFor` at `weather-field.ts:347` has no caller outside `validity/authority-map.ts:111`.
- Exposure tool: `get_spatial_exposure` at `src/farmbench/tools/registry/quotes.ts:931`.
- Self-referential assertion: only consumer of the temperature/solar floors is `spatialCorrelationPasses` inside `assertSpatialWeatherCorrelationFloors`.

## Not verified dynamically

- Realized profit of a diversified versus concentrated footprint on `--seed 1`. Requires running the season; recommended as a follow-up counterfactual (finding M-4).
