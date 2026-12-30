# Stage 1 — Orientation

Question: do `get_field_status` and `get_climate` (with the rest of the read surface) expose humidity, rainfall and leaf-wetness / infection-pressure indicators?

## Evidence

- `runtime-probed` (seed `1`, session at `2026-12-28`, day 1):
  - `get_observation` → `weather.relativeHumidityPct = 80.9`, `precipMm = 0.8`, `isWetDay = true`, `pWetTomorrow = 0.169`, `meteorologicalSeason = "MAM"`, plus a `forecastOutlook` band with `relativeHumidityPct`.
  - `get_field_status` → per-field keys include `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm`, `leafWetnessHours`, `infectionPressure`, `rotationPathogenPressure`, `sclerotiniaPressure`. **No `relativeHumidityPct` key** on the field row, even though the handler computes `weatherForRead` at the top of the request.
  - `get_climate` → `{ regime: null, history: [], definition: null }` on year zero (regime is null until a later year), as documented.
  - `get_disease_risk` (undocumented in `lat.md`) → `{ fields: [{ fieldId, cropId, infectionPressure, leafWetnessHours, treatmentBand }], enablingTool: "scout_field" }`; on a fixture stand with `infectionPressure = 0.42`, `leafWetnessHours = 15`, it returned `treatmentBand: "watch"`.
  - `get_weather_forecast` needs `days` (1–7, not `horizonDays`); its point forecasts carry `relativeHumidityPct`, its confidence bands do not.
  - `get_field_microclimate` → `localWeather` carries `tMinC`, `tMaxC`, `precipMm`, `windMs` (no `relativeHumidityPct`).

- `source-verified` anchors:
  - `src/farmbench/engine/observe.ts#buildObservation` (line 5509) builds the field observation; `src/farmbench/engine/observe-views.ts` emits `leafWetnessHours` / `infectionPressure` for a stand (≈5968).
  - `src/farmbench/tools/registry/observability.ts` `get_field_status` (line 501) publishes `leafWetnessHours` / `infectionPressure` (line 724) and `rainMmLast24h/48h` (≈616); `get_field_microclimate` (line 2531) builds `localWeather` (≈2571).
  - `src/farmbench/tools/registry/quotes.ts` `getDiseaseRisk` (line 914) publishes the per-field pressure/band.
  - `src/farmbench/engine/observe-alerts.ts` raises `crop:infection:<field>` at `stand.infectionPressure >= 0.5` (line 1659) with `enablingTool: "get_spray_stop_status"`, and `crop:spray_window:<crop>:<field>` from `cropSprayWindowAlert` (line 1705).
  - `lat.md/weather.md` (`Daily weather`, `Forecasts`) and `lat.md/precision-agronomy.md` (`Pest pressure`) describe these indicators.

- `runtime-probed` alert path: with a fixture corn stand at `infectionPressure = 0.42` no infection alert was raised; at `0.60` the observation returned
  `crop:infection:F-001` (`"F-001 leaf-wetness disease pressure is 60%; call get_spray_stop_status before spraying"`).

## What works

- `get_observation` exposes the full daily weather record including a real, non-neutral `relativeHumidityPct`, precipitation and the forecast band.
- `get_field_status` exposes field rain accumulators, leaf-wetness hours and infection pressure whenever a stand exists.
- `get_disease_risk` is an unambiguous, paid-free read of the persisted pressure and a treatment band.
- Infection-pressure alerts fire at 0.5 and name an enabling tool.

## What is broken / missing for an agent

1. **`get_field_status` has no `relativeHumidityPct`** even though the handler already resolves `weatherForRead`. The orientation read pairs rain/wetness with no humidity.
2. **`get_field_microclimate.localWeather` omits `relativeHumidityPct`**, so a per-field humidity read is impossible.
3. **`get_weather_forecast` confidence bands omit humidity** (only the point value is returned), unlike the observation `forecastOutlook`.
4. **`get_disease_risk` is not documented in `lat.md`** (`tool-catalog.md`/`tool-domains.md` never name it), so an agent relying on docs will not discover the cheapest disease read.
5. The 0.5 alert threshold is a hard-coded constant; first-year corn on seed 1 peaked at ~0.48, so the alert may never fire (see Stage 4).

## How to fix

- `src/farmbench/tools/registry/observability.ts` (`getFieldStatus`, around the field row composition ≈700): add `relativeHumidityPct: weather?.relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT` and publish `diseaseRiskBand` from the same profile-based helper used by `get_disease_risk`.
- `observability.ts` (`get_field_microclimate` ≈2571): add `relativeHumidityPct: local.relativeHumidityPct` to `localWeather`.
- `src/farmbench/tools/registry/observe.ts` (`get_weather_forecast`): include the `relativeHumidityPct` band when a premium/detailed read is available (mirror `publishedForecastBand`).
- Document `get_disease_risk` in `lat.md/tool-catalog.md` alongside `scout_field`.

## Verdict for the stage

**Works, with minor visibility gaps.** The daily humidity signal and field-level leaf-wetness/infection-pressure reads exist; humidity is missing from the field-status row and microclimate payload, and the disease-risk tool is undocumented.
