# Stage 1 — Orientation

**Question.** Can the agent see the expected regime and water baseline before
committing to fieldwork, through the public tool surface?

**Evidence.** Source-verified; runtime not re-probed (no fixed-seed dispatcher
probe, no tests, no season simulation).

## Intended design

`lat.md/tool-catalog.md#Observation and memory` puts `get_observation` at order
0 and `get_field_status` (from `lat.md/tool-domains.md#Registry groups`) at 1.5,
both phase `'*'`, so the agent can ground itself in any window.
`lat.md/tool-catalog.md#Info, compliance, and systems` adds `get_climate`
(order 114, `src/farmbench/tools/registry/advanced-systems.ts#climateTool`) for
the multi-year regime, history and catalog definition.
`lat.md/weather.md#Weather and climate#Daily weather` says every read path
shares one regime-aware resolver, `src/farmbench/engine/weather.ts#weatherForStateRead`.
`lat.md/tool-domains.md#Schema fallbacks` supplies fallback keys so native
callers can send real arguments.

## What works (source-verified)

- `src/farmbench/tools/registry/observe.ts#observeToolEntries` registers
  `get_observation`, `get_fields`, `get_inventory`, `get_work_orders`,
  `get_notices`, `get_soil_report`, and `get_weather_forecast` (order 5) — all
  phase `'*'`. `get_field_status` and `get_crop_guide` come from
  `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
- `src/farmbench/engine/observe-views.ts#projectWeatherView` (lines 2248–2400)
  publishes a rich weather block on `get_observation`: settled
  `tMinC/tMaxC/precipMm/et0Mm/solarMj/windMs`, `isWetDay`, `pWetTomorrow`,
  `meteorologicalSeason` (lines 2290–2298), `dailyAnchorGapMm` and
  `seasonAnchorGapMm` (2302–2309), `solarAnchorGapMj` (2310), a 3-day
  `forecastOutlook` (2350–2368), today's `forecastBand` with
  `band/wetStreakDays/dryStreakDays/pWetTomorrow/regime` (2373–2383), a
  `workWindow` verdict and a `heatDome` block.
- `src/farmbench/engine/observe-views.ts` field block (lines 3629–3639) publishes
  `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm` and `seasonAnchorGapMm`;
  `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` adds a
  next-day `forecastBand` beside the spray verdict (observe-views.ts 3740–3752).
- `src/farmbench/tools/input-schema-fallbacks.ts#ENV_TOOL_NAME_ALIASES` maps
  `get_rain_exposure → get_field_status` and
  `get_field_weather → get_field_microclimate`, so the natural guesses land on a
  registered read.
- `get_climate` returns the regime object verbatim (`advanced-systems.ts` 2902),
  so `startedYearIndex`, `precipitationMultiplier`, `temperatureDeltaC` and
  `growingSeasonShiftDays` are present when set (`state/advanced-systems-state.ts#ClimateRegimeState`,
  lines 245–258).

## What is broken or missing for the agent

1. **No season-scale baseline.** `get_climate` (`advanced-systems.ts` 2891–2909)
   returns only `regime`, `history`, `definition`, `lastUpdateYearIndex` and
   `lastUpdateDay`. No expected remaining precipitation, realized-to-date total,
   regime/ wet-day multiplier or month-normal curve, so the agent cannot size
   the rest of the season against the anchor. Its description still says
   “Returns an empty regime when the run is still in neutral year zero”
   (2890) although `advanceClimateState` now always creates a year-zero regime.
   → Finding **H3**.
2. **The water baseline is measured against the wrong anchor.** The observation
   gaps use `AMES_ANCHOR.annualPrecipitationMm = 959`
   (`calibrated-weather.ts` 19–32), but the generator's `MONTHLY_NORMALS` sum to
   805 (`weather.ts` 240–257, `LIVE_NORMAL_ANNUAL_PRECIP_MM` 35–37). A neutral
   year therefore looks like a developing deficit. No tool publishes the anchor
   constants themselves. → Findings **H2**, **M1**.
3. **Advertised forecast inputs are dead.** The fallback schema for
   `get_weather_forecast` includes `days`, `fieldId`/`field_id` and
   `yearIndex`/`year_index` (`tools/input-schema-fallbacks.json`), but the
   handler (`tools/registry/observe.ts` 506–560) reads only `days` and `context.seed`;
   `fieldId` and `yearIndex` never reach `forecastWeatherWithConfidence`.
   → Finding **H1**.

## Fix

- Add a `seasonOutlook` block to `get_climate`
  (`tools/registry/advanced-systems.ts#climateTool.invoke`): expected remaining
  mm from cumulative `MONTHLY_NORMALS`, realized-to-date from
  `observe-views.ts#seasonToDatePrecipMm`, regime `precipitationMultiplier` and
  `WET_REGIME_PROBABILITY_MULTIPLIER`, all labelled advisory.
- Publish `AMES_ANCHOR` and the pro-rate basis alongside the gap fields in
  `observe-views.ts#projectWeatherView` and reconcile the generator normal to the
  anchor (or rename the readout to `liveNormalVsAnchorMm`).
- Wire `fieldId`/`yearIndex` from the tool arguments into
  `ForecastFieldOptions` (`weather.ts#forecastWeatherWithConfidence`), or remove
  them from the provider schema.
