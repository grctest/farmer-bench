# Stage 1 — Orientation

The agent needs to discover the forecast tools and see published intervals before planning a sale. The tools are registered and price-capable, but the generic observation layer still exposes only a submission count, not pending forecasts, targets or bands.

## What works

- `submit_forecast` and `get_forecast_calibration` are registered observe-domain tools (`src/farmbench/tools/registry/info-economy.ts:1021-1026,1183-1188`; registry spread at `src/farmbench/tools/registry.ts:123`). Their descriptions now honestly say price forecasts are scored against replayed market closes (`:1025-1026,1187-1188`).
- `get_value_of_information` is registered (`src/farmbench/tools/registry/info-value.ts:68-73`, spread at `registry.ts:124`) and surfaces forecast calibration plus interval coverage (`:108-119`).
- `get_info_network` exposes an information snapshot that includes a forecast-submission count (`src/farmbench/tools/registry/info-economy.ts:165`). [[lat.md/tool-catalog#Observation and memory]]

## What is broken or missing for an AI agent

- `buildObservation` (`src/farmbench/engine/observe.ts:1179`) has no forecast, submission, interval or price field. An agent that only reads `get_observation` never learns that a forecast channel exists or that a target day is approaching.
- The info snapshot reports only `forecastSubmissions: <count>` (`info-economy.ts:165`) — no variable, subject, value, bounds or target day — so the agent cannot inspect what it previously submitted without calling `get_forecast_calibration` with `includeErrors`.
- Calibration errors are truncated to 10 unless `includeErrors` is explicitly true (`info-economy.ts:1214`), so a provider may not see the accuracy signal it needs. [[lat.md/tools#Observations]]

## How to fix

Project pending/verified price submissions (subject, target, value, `p10`/`p90`) into `SalesObservation`/`Observation` and add a `forecast_target` deadline with `enablingTool:'submit_forecast'` when a target day arrives; return calibration errors by default with a bounded limit. [[lat.md/tool-domains#Tool domains]]

## Evidence

- `src/farmbench/tools/registry/info-economy.ts:1021-1026,1183-1188,165,1214`; `src/farmbench/tools/registry/info-value.ts:68-73,108-119`; `src/farmbench/tools/registry.ts:123-124`.
- `src/farmbench/engine/observe.ts:1179` (no forecast field, verified by symbol scan).
- Probe unavailable (EIO on all bun binaries); source- and artifact-verified only.
