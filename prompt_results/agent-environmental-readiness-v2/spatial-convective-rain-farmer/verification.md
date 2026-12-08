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

## Enhancement pass

Re-verified every material claim against current source (no runtime probe; fixed setup if runtime were mentioned: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days - marked runtime not re-probed).

- Confirmed in source: M-1 (`calibrated-weather.ts:250-290`), M-2 (`spatial/weather-field.ts:347-443`; sole reference `validity/authority-map.ts:111`), M-4 (`engine/scoring.ts:1028`; counterfactual at `runner/lifecycle-drivers-environmental.ts:1094-1100` is a soil lens), L-1 (`spatial/weather-field.ts:307-313`), L-2 (`weather.ts:866-871` vs `weather-field.ts:251-254`), L-3 (`weather.ts:791,808` vs `:1503-1509`).
- Corrected: M-3 - pairwise correlation is absent from the default observation (`tools/registry/quotes.ts:931-978` is the only read), but field coordinates are published (`observe.ts:913`; `observe-views.ts:2350-2362`).
- New: NEW-01 - `cellDelta` (`weather-field.ts:249-254`) always applies distance decay to precipitation, while `fieldWeather` (`weather.ts:866-871`) separates uniform stratiform from distance-decayed convective rain; `grid-tick.ts:701-706` passes no wet-day/convective signal.
- Could not verify: any 365-day profit outcome (requires a season run, not authorized).
- Queries used: read `calibrated-weather.ts:220-320`, `spatial/weather-field.ts:60-443`, `weather.ts:320-379,775-909,1485-1534,1920-2029`, `spatial/grid-tick.ts:660-729`, `tools/registry/quotes.ts:900-979`, `runner/lifecycle-drivers-environmental.ts:380-459,1040-1119`; grep `standardCellWeatherFor`, `cellWeatherInputs`, `get_spatial_exposure`, `microclimateForIdentity`, `locationForMicroclimateIdentity`, `fieldLocationFromId`, `assertSpatialWeatherCorrelationFloors`, `convectiveCellIntensity`, `scoreFarmRun`.
- Evidence classes: source-verified for all findings; runtime-probed 0 (runtime not re-probed); committed-artifact 0; historical 0.
