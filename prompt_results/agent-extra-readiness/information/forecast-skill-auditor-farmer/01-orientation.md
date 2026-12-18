# Stage 1 — Orientation: what the agent can see before it acts

## Documented contract

- `lat.md/weather.md#Forecasts`: "Intervals and confidence accompany each forecast so agents can plan under uncertainty"; the observation publishes p10/p50/p90 bands with a `central-80-band` label, not a bare point, and those bands back `weatherOutlook`, `forecastOutlook` and the field spray verdict.
- `lat.md/marketing-channels.md#Marketing plans`: forecast submissions are captured for later error analysis, MAE/RMSE/bias available per variable, pending forecasts reported, "forecast interval coverage" via value-of-information.
- `lat.md/information-programs.md#Advice and rumours`: `get_value_of_information` scores interval coverage across both weather and price forecasts; a price forecast exposes a read-only `actual` only when the bounded market close is recorded.
- `lat.md/tool-catalog.md#Provider schema surface`: generated tool schemas expose one key per alias pair; mutation tools keep described arguments plus `action`/`verb`.

## Source-verified trace (live caller chains)

**Weather band publication (works):**
`tools/registry/observe.ts#observeToolEntries` (`get_observation`) → `forecastWeatherWithConfidence` (`tools/registry/observe.ts:555`, `engine/weather.ts:691`) → `forecastInterval` (`engine/weather.ts:1751`) → `tightenForecastInterval` / `coarsenForecastInterval` (`tools/registry/observe.ts:118,566,572`) → `engine/observe-alerts.ts#publishedForecastBand` (`:2095`, label `FORECAST_UNCERTAINTY_LABEL` at `:2053`) → `engine/observe.ts#buildObservation` weather view (`:1043-1063`, `:1370-1371`, `:3070-3073`, `:4240-4285`) which calls `assertForecastNotSettlementInput` (`:4275`; definition `engine/weather.ts:203`) so `basis:'advisory-forecast'`, `settlementInput:false`.

**Forecast state surfaced in observation (partly dead, see stage 8):**
`engine/observe.ts#v6ObservationViews` (`:221-228,688-694`) publishes `forecast.subjects`, `forecast.count`, `resolvedCount` and `enablingTool: 'get_forecast_calibration'`; `engine/observe-views.ts` sales slice (`:1979-2012`) publishes each forecast's `p10`/`p90`, `resolved` and `error`.

**Submission tools are reachable (works):**
`submit_forecast` (`tools/registry/info-economy.ts:1191`, order 84, domain `observe`, phase `*`) and `get_forecast_calibration` (`:1364`, order 84.5) are in `tools/registry.ts#TOOL_REGISTRY` via `infoEconomyToolEntries` (`:58,145`); `availableToolsForState` (`:1054-1088`) applies no state gate to either — only `hire_contractor`, `sell_product`, livestock-only names and prerequisites are filtered. `get_value_of_information` (`tools/registry/info-value.ts:80`, order 85.5) is likewise registered.

## What works

- An agent can call `get_observation` in any phase and see genuine p10/p50/p90 weather bands for upcoming days, with the `central-80-band` label and an explicit `settlementInput:false` advisory basis.
- The enabling tools (`get_forecast_calibration`, `submit_forecast`) are advertised in the observation and are actually callable in every phase.

## What is broken / missing for an AI agent

- **The submission schema hides interval bounds.** `src/farmbench/tools/input-schema-fallbacks.json` lists `submit_forecast` keys (`variable`, `value`, `subjectId`, `targetDay`, `targetYearIndex`, `horizonDays`, …) but **no `p10`/`p90`**. `tools/registry.ts#fallbackInputSchema` (`:435`) → `#mutationToolArgKeys` (`:392`) therefore omits them from the provider `inputSchema`; `tools/registry.ts#VALIDATION_ARG_KEYS` (`:638`) also omits them, and `validationSchemaFor(domain, true)` (`:260`, `additionalProperties:false`) is what `runner/tool-validation.ts#validateToolArgs` (`:252,290`) enforces. So even a hand-sent `p10`/`p90` is rejected at dispatch. The handler reads them (`info-economy.ts:1266-1287`) but the agent can never supply them. Docs promise interval submission; the schema cannot submit it.
- `coarsenForecastInterval` (`tools/registry/observe.ts:118-128`) drops the `variable` identity from the free-tier published band (see stage 3).

## Fix

Add `p10`/`p90` (and a `subject_id` alias) to the generated `submit_forecast` key table in `src/farmbench/tools/input-schema-fallbacks.json`, regenerate the adjacent TS/JSON pair, and give `submit_forecast` an explicit `schemaWithExtraArgs('submit_forecast','observe',{p10:…,p90:…})` (pattern: `tools/registry/schema-extras.ts#schemaWithExtraArgs`) so the provider sees the interval fields; regenerate `api-manifest.json` if the export set changes. Do not rely on the domain-wide migration schema to carry tool-specific keys.
