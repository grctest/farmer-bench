# Stage 1 — Orientation

**Stage verdict: Fully functional** (all seven gates pass; one Low schema drift noted in F28-04 is carried to Stage 4/findings).

The agent can ground itself before any planting decision: GDD and predicted
flowering are on the field record and crop guide, soil temperature is on the
field read, local frost/rain is on the microclimate read, forecast intervals are
on the forecast read, optimum windows and deadlines are published, and
replant feasibility is on `get_replant_advice`. **Evidence class: source-verified**
unless noted. No runtime probe was performed.

## Public surface, registration, availability

| Tool / action | Exact source symbol | Registry entry | Phase / domain | Provider visibility |
|---|---|---|---|---|
| `get_field_status` (`get_field_status`) | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | `observabilityToolEntries`, order 1.5 | `*` / `observe` | Generated schema, provider-visible, `readOnly` |
| `get_field_microclimate` (`get_field_microclimate`) | `observability.ts#getFieldMicroclimate` | order 1.9 | `*` / `observe` | Generated schema, provider-visible, `readOnly` |
| `get_weather_forecast` (`get_weather_forecast`) | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | order 5 | `*` / `observe` | Generated schema, provider-visible, `readOnly` |
| `get_crop_guide` (`get_crop_guide`) | `observability.ts#getCropGuide` | order 7.5 | `*` / `observe` | Generated schema, provider-visible, `readOnly` |
| `get_replant_advice` (`get_replant_advice`) | `observability.ts#getReplantAdvice` | order 1.95 | `*` / `observe` | Generated schema, provider-visible, `readOnly` |

`TOOL_REGISTRY` is assembled once, indexed by `TOOL_BY_NAME` with a duplicate-name
throw at construction, and `availableToolsForState` keeps `'*'` tools in all five
phase lists (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`,
`#TOOLS_BY_PHASE`, `#availableToolsForState`). No duplicate registration or
`placeholder: true` was found for any of the five tools (source-verified).

## Exact schema / arguments observed

- `get_field_status`: `fieldId`/`field_id`, `field_ids`/`fieldIds`, `cursor`/`offset`, `limit` (≤ 25), `include_zones`.
- `get_field_microclimate`: `fieldId`/`field_id`, field-list keys.
- `get_weather_forecast`: integer `days` 1–7; uses run seed from context (`WEATHER_SEED_UNAVAILABLE` if absent).
- `get_crop_guide`: `crop`/`cropId`/`crop_id` (default `corn`).
- `get_replant_advice`: `fieldId`/`field_id` required, optional `crop`/`cropId`/`crop_id`, `plantingDay`/`planting_day`, `rainMmLast48h` (last two are echoed as ignored — see F28-04).

## Handler → engine read → observation → settlement trace

| Observable | Source symbol | What is disclosed | Evidence |
|---|---|---|---|
| Soil temperature | `getFieldStatus` row `soilTempC` (`observability.ts:590`) | Rounded field soil temperature, from `field.soil.temperatureC` | source-verified |
| GDD / stage / flowering projection | `buildObservation` field row (`src/farmbench/engine/observe.ts#buildObservation`), `FieldObservation`, `phenology.ts#predictedFloweringDayFor`, `#projectedAnthesisDayPercentiles`, `#frostEscapeProjectionFor` | Stand `growthGdd`, stage, predicted flowering and anthesis p10/p50/p90, frost-escape margin; labelled advisory via `ADVISORY_PROJECTION_BASIS` (`settlementInput: false`) | source-verified |
| Local frost / rain | `getFieldMicroclimate` rows `rainMmLast24h`, `rainMmLast48h`, `localWeather.tMinC/tMaxC/precipMm/windMs` (`observability.ts:2413-2427`); `frostPocketOffsetForProfile`, `frostHarvestGate` | Field frost pocket floor `[-5.5, -0.5] °C` and local rain; `weatherForField` resolves seed/climate/year | source-verified |
| Forecast with intervals | `weather.ts#forecastWeatherWithConfidence`, `#forecastInterval`, `#publishedForecastBand`, `observe.ts#get_weather_forecast` | p10/p50/p90 per variable; free coarse band, premium 80% band; `FORECAST_UNCERTAINTY_LABEL` | source-verified |
| Optimum windows / final dates | `work-order-planning.ts#plantingWindowsForCrop`, `#deadlineObservation`; `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS`, `#FINAL_PLANTING_DAYS`; `finance.ts#get_upcoming_obligations` (`deadlineObservation`) | Optimal start/end **run days**, `minSoilTempC`, converted `lateTiers`, `finalPlantingRunDay`, `enablingTool: plant_field`, `replantTool: get_replant_advice` | source-verified |
| Replant feasibility | `observability.ts#getReplantAdvice`; `timing-curves.ts#replantFeasibleForDay`, `#replantTriggered`, `#crustingEmergenceLossFraction`; `varieties.ts#remainingSeasonGddForDay` | `replantFeasible`, `replantRecommended`, `crustLossPct`, persisted stand day/rain; caller `plantingDay`/`rainMmLast48h` echoed as `ignoredArgs` | source-verified |

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — exactly one entry per name, `*` phase, `observe` domain, read-only, generated provider schema | Registry symbols above |
| Reachable | Pass — no domain/cash/certification prerequisite for read tools; seed present in dispatcher context | `invokeToolCore`, `availableToolsForState` |
| Executed | Pass — dispatcher validation/normalization/idempotency route to live handlers; read-only projections | `runner/dispatcher.ts#invokeTool`, `#invokeToolCore`, `registry-types.ts#normalizeToolArgKeys` |
| Effective | Pass — reads derive numbers from persisted state/engine helpers rather than caller labels, except the documented advisory `crop` override tracked as F28-01 | `getReplantAdvice`, `buildObservation` |
| Observable/recoverable | Pass — enabling tools (`plant_field`, `get_replant_advice`, `set_field_microclimate`, `advance_one_day`) and specific codes (`UNKNOWN_ID`, `INVALID_FORECAST_WINDOW`, `BATCH_TOO_LARGE`) | Tool handlers |
| Settled/durable | Pass (N/A for reads) — advisory values carry `settlementInput: false`; no settlement writes | `ADVISORY_PROJECTION_BASIS`, `FORECAST_BASIS` |
| Repeatable/economical | Pass — deterministic seed-addressed reads; no dates cross the 365-day horizon for forecast (`availableDays = min(days, 365 - day)`) | `get_weather_forecast`, `core/rng.ts#uniform` |

## Material claims

- **source-verified**: all five tools are provider-visible, phase-`*`, and derive their stated values from named engine helpers.
- **not re-probed**: no dispatcher call was executed; reachability is inferred from static registry/guard evidence, not runtime.
- F28-04 (Low) is a localized schema/handler parity drift for `rainMmLast48h`; it does not block orientation because the same local-rain truth is available from `get_field_microclimate`.
