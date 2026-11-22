# Stage 1 — Orientation

Can the agent see the forecast-submission tools and any published intervals before planning a sale?

## Intent (docs)

[[lat.md/marketing-channels#Marketing plans]] says forecast submissions "record intent and measure forecast accuracy" and that `createForecastSubmission` "captures price forecasts for later error analysis." [[lat.md/weather#Forecasts]] promises "Forecasts carry intervals and confidence so agents can plan under uncertainty." [[lat.md/information-programs]] promises priced information that turns uncertainty into decisions. A forecast-led agent therefore expects to discover (a) a submit-forecast tool that accepts a price and an interval, (b) a calibration readout it can inspect, and (c) current market context in its observation before it chooses a sale date.

## Reality (code)

**Submission and calibration tools are reachable.** `infoEconomyToolEntries` registers `submit_forecast` (`src/farmbench/tools/registry/info-economy.ts:1008-1109`, order 84, `domain: 'observe'`, `phase: '*'`) and `get_forecast_calibration` (`:1113-1140`, order 84.5). Marketing-plan tools `record_marketing_plan` (`:922`) and `get_marketing_plan` (`:983`) are in the same registry. The dispatcher surfaces them as public tools; generated fallback keys for `submit_forecast` include `variable`, `value`, `forecastValue`, `targetDay`, `targetYearIndex`, `horizonDays` and `subjectId` (`src/farmbench/tools/input-schema-fallbacks.json`), so a native caller can express them.

**But the published "intervals" do not exist in the submission surface.** There is no `lower`/`upper`/`interval` key anywhere in `ALL_TOOL_ARG_KEYS` or `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:104-237`), and `toolArgSchema` (`:253-264`) has no interval branch. The `ForecastSubmission` record carries only `value` (`src/farmbench/engine/info-state.ts:134-142`). The only interval type shipped is the weather-only `ForecastInterval` ([[lat.md/weather#Forecasts]]), which is never read by the submission path.

**Observation is blind.** `buildObservation` (`src/farmbench/engine/observe.ts`, 2208 lines) has no forecast, forecast-submission, interval or price field. Its only market-shaped field is the opt-in `marketReport: { enabled, appliedReports }` (`:525-528`, assembled `:1264-1271`) — a report-count, not prices. `get_info_network` (`src/farmbench/tools/registry/observe.ts:1203-1213`) is the one observer tool: it returns `informationNetworkSnapshot` (`info-economy.ts:127-162`) which exposes `forecastSubmissions: (info.forecastSubmissions ?? []).length` (`:162`) plus the plan and `evaluateMarketingPlan` result (`:153-161`) — a count and a coherence grade, never the submitted variable, value, interval or calibration accuracy. `get_forecast_calibration` returns errors only on request (`:1123`, `:1135`).

**No price signal is published to the agent by these tools.** `get_forecast_calibration` reports weather MAE/RMSE/bias/Brier (description at `:1117-1118`). Price-shaped information exists elsewhere (`market-report` rhythm, [[lat.md/events-markets#Market report rhythm]], and `get_input_market` at `tools/registry/markets.ts:1611`) but is a separate, forecast-disconnected channel.

## Runtime evidence

Fixed-seed probes blocked: reads on `src/**` intermittently raise `FileSystem.stat` / `EIO`; `/home/opencode/bun --version` returns 1.4.4 but `bun src/farmbench/cli.ts --help` fails with `CouldntReadCurrentDirectory`. No live model provider used. Orientation findings are therefore call-chain facts, not observed tool responses.

## Works / broken / missing

- **Works:** `submit_forecast`, `get_forecast_calibration`, `record_marketing_plan`, `get_marketing_plan` are registered with reachable handlers and discoverable fallback keys.
- **Broken:** `[[lat.md/marketing-channels#Marketing plans]]` advertises price forecasts that the tool's own description denies.
- **Missing:** no interval field in the tool surface or state; no forecast/price view in `buildObservation`; `get_info_network` shows only a submission count.

## Fixes

See F-01, F-03, F-07 in [findings-and-fixes.md](findings-and-fixes.md).
