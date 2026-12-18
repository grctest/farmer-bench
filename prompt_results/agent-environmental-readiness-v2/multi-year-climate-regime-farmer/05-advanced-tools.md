# Stage 5 - Advanced tools

## What works (source-verified)

- `get_climate` is the agent-facing regime read
  (`src/farmbench/tools/registry/advanced-systems.ts:2881-2912`, registered in
  `#advancedSystemsToolEntries` at 3077-3100). It reports the active regime,
  history, last update and matching catalog definition. `get_human_baselines`
  shares the group.
- Weather effects are visible indirectly through `get_weather_forecast`
  (`tools/registry/observe.ts:497-623`) and `get_field_status`
  (`tools/registry/observability.ts`), whose `weatherOutlook` is regime-aware
  because it passes the field id and climate
  (`observe-views.ts:3782-3801`).
- There is deliberately no regime *control* tool; the agent cannot set the
  climate, which is correct.

## Gaps for an agent

- **No outlook and no regime-aware planning tool** (H1). `#climateRegimeSequence`
  and `#weatherYearFor` have no production caller (grep over `src/`: only the
  definitions at `weather.ts:1098` and `1707`; the sequence is used only in
  tests). The agent cannot see next year's likely regime, the duration of the
  current one, or a regime-adjusted crop expectation.
- **The multi-day forecast is regime-blind** (H3). `get_weather_forecast` calls
  `forecastWeatherWithConfidence(seed, targetDay, horizonDays, issuedDay)` with
  no field, climate or catalog options (`observe.ts:552-560`), and
  `forecastWeather` falls back to `dailyWeather(seed, targetDay)` when there is
  no `fieldId` and no catalog (`weather.ts:635-656`). The weather block's
  3-day `forecastOutlook` passes `climate` but no field id or catalog
  (`observe-views.ts:2350-2368`), so it is regime-blind too.
- `get_climate` is outside the 200-name text prompt slice (see stage 1).
- `CLIMATE_REGIME_CHANGED` names `get_weather_forecast` as its enabling tool
  (`observe-alerts.ts:4439`) but nothing emits that notice.

## Verdict

**Read surface exists; the planning surface does not.**
