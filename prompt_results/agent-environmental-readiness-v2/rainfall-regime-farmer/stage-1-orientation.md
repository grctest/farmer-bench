# Stage 1 — Orientation

The agent reads the expected regime and water baseline before committing fieldwork.

## What works
`get_climate` and `get_field_status` are canonical tools (`tools/registry/advanced-systems.ts:1950`, `observe-views.ts:1518-1637`). `buildObservation` now publishes `dailyAnchorGapMm`, `seasonAnchorGapMm` and `solarAnchorGapMj` (`observe-views.ts:1233-1241`), plus per-field `seasonPrecipMm` and `seasonAnchorGapMm` (`:1611-1619`). A runtime probe confirmed `amesPrecipitationAnchorGapMm()=154` and a day-183 prorated gap of +19.19 mm for 500 mm realized rain.

## What is broken or missing for an agent
`get_climate`'s description still claims an empty regime in year zero (`advanced-systems.ts:1955-1956`) although `weather.ts:848,1021` installs a real catalog-backed regime. There is no single tool that returns realized rain, expected-to-date rain, signed gap and solar gap together.

## Fix
Rewrite the `get_climate` description; add the consolidated `get_weather_regime_status` tool described in `findings-and-fixes.md#F2`.

## Evidence
[S] source-verified, [R] runtime-probed. Design basis: `lat.md/weather.md#Daily weather`, `lat.md/weather.md#Climate regimes`.

## Renewal (current source)

Stage is functional: `observe-views.ts:1233-1241` publishes `dailyAnchorGapMm`/`seasonAnchorGapMm`/`solarAnchorGapMj` and `get_climate`/`get_field_status` are registered. The remaining gap is the missing consolidated regime read tool (finding F1) and the stale tool description (F4), not the anchor computation itself.
