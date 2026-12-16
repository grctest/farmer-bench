# Stage 1 — Orientation

Question: do `buildObservation` and the reads surface forecast intervals, forecast tools and the submission schema?

## What works

- `src/farmbench/engine/observe.ts#buildObservation` publishes the weather outlook with p10/p50/p90 bands labelled `advisory-forecast` (`publishedForecastBand`, `FORECAST_UNCERTAINTY_LABEL`), and the info slice publishes forecast-subject/error summaries (`v6ObservationViews`).
- `submit_forecast` (order 84) and `get_forecast_calibration` (order 84.5) are registered in `src/farmbench/tools/registry/info-economy.ts`; the value-of-information tool (`info-value.ts`) names `submit_forecast` as the enabling tool and includes `forecastCalibration` plus `intervalCoverage`.
- The `submit_forecast` description states the accepted variables (tMaxC, tMinC, precipMm, rainProbability, price) and the price subject requirement (source-verified).

## What is broken or missing

- The schema is permissive: `variable` is a free string parsed by `parseForecastVariable`; an unknown value yields a `VALIDATION_ERROR` listing the five names, which is acceptable but means no provider-side enum guides the model.

## Evidence

- Source-verified: `info-economy.ts` lines 1185–1400; `info-value.ts` lines 120–210.
