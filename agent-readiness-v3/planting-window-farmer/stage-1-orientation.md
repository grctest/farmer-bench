# Stage 1 — Orientation

## Intended behavior

An agent should open a season by reading field status, climate and forecasts and see the inputs its edge depends on: GDD progress, per-field soil temperature, each crop's optimum planting window, the soil-temperature gate, and upcoming final-planting deadlines. `lat.md/crops#Crop development` says GDD is advanced by `src/farmbench/engine/phenology.ts#gddForDay` and `stageForGdd`; `lat.md/weather#Daily weather` and `#Forecasts` describe seeded daily weather and confidence-bearing forecasts; `lat.md/tools#Observations` says `src/farmbench/engine/observe.ts#buildObservation` projects fields, alerts and deadlines to the agent.

## What works now

- `get_field_status` returns per-field `soilTempC`, `gddAccrued`, `soilWaterMm`, `trafficable`, current `crop` and `stage`, plus prescriptions and zone count. Seed 1 opening field F-001: 40 acres, `soilTempC:10`, `gddAccrued:0`, no crop. Probe-confirmed. The same fields are in `FieldObservation` (`src/farmbench/engine/observe.ts:168-186`, built at `:648-663`).
- `get_weather_forecast` returns 7-day point forecasts with p10/p50/p90 intervals per variable (probe: day-2 `tMinC:2`, day-3 `tMinC:-0.4`). Backed by `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` (`lat.md/weather#Forecasts`).
- `get_climate` is callable (returns `{regime:null, history:[], definition:null}` on seed 1) and `get_action_capacity` reports crew/machines (1 crew, 10 machines) so the agent can judge planting throughput.
- `listTools()` exposes 401 tools; all stage-1 reads are present. Tool argument fallbacks cover `field_id`, `crop`, `days`, and the timing arguments (see stage 3).

## What is broken or missing now

1. **No optimum window, soil-temp gate, or final-planting deadline is visible (PW-02, High).** `get_crop_guide` is described as a bulletin of "stages, GDD targets, planting windows..." (`src/farmbench/tools/registry/observability.ts:1009-1010`) but its returned data contains only `gddTarget`, `bulletin.stages`, intercrop/strip text, `thresholds`, and `options` (`:1035-1105`). There is no `optimalStartDay`, `optimalEndDay`, `minSoilTempC`, or `finalPlantingDay`. The agent cannot learn that corn's optimum is Jan 121 (run day 62) or that its final date is Jan 150 (run day 91).
2. **No planting deadline in the observation deadline list (PW-02, High).** `namedDeadlines` in `src/farmbench/engine/observe.ts:1608-1770` enumerates contract deliveries/payments, insurance sales-closing/acreage/premium, certification, lease, non-crop renewal and compliance filings — but nothing from `FINAL_PLANTING_DAYS` (`src/farmbench/engine/timing-curves.ts:687-702`). The only deadline signal is reactive, at the moment of a late order (stage 5).
3. **The provider prompt supplies intent, not dates (PW-02, High).** `src/farmbench/providers/prompt.ts:95` says "Plant inside the crop window; a freeze forecast needs frostOverride on planting." It never publishes the window numbers, so a text-only caller has no way to compute them.
4. `get_climate` is empty on a standard seed-1 opening; that is consistent with `lat.md/weather#Climate regimes` being an opt-in seam, not a defect.

## Exact fixes

- Add a `plantingWindows` block to `get_crop_guide` data in `src/farmbench/tools/registry/observability.ts:1035-1105`, sourced from `PLANTING_SLOPES` and `FINAL_PLANTING_DAYS` (`src/farmbench/engine/timing-curves.ts:32,687`) plus `CALIBRATED_PLANTING_WINDOWS` (`:270`), with each day converted from Jan-based to run-day via `runDayFromJanDayOfYear` so the agent reads its own calendar.
- In `src/farmbench/engine/observe.ts#namedDeadlines`, push one deadline per unplanted crop with a `FINAL_PLANTING_DAYS` entry, `enablingTool:'plant_field'`, once the crop's optimum window opens. This makes "stay inside insurance deadlines" an actionable prompt signal rather than a post-hoc warning.
- Extend `src/farmbench/providers/prompt.ts:95` to name the current run day and the open crop windows from the same source, keeping the text and tool surfaces consistent.
