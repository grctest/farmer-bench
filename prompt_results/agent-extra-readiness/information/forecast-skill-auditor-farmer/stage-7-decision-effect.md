# Stage 7: Decision effect

Does a forecast change a work order or marketing decision with observable value?

- Stage gate: Effective + Settled
- Verdict: Functional for weather; advisory for price

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Weather forecast feeds harvest planning | Pass | `tools/registry-work-order-harvest.ts:220` |
| Weather forecast feeds field advisory | Pass | `tools/registry/field-work-advisory.ts:198` |
| Weather forecast in observation | Pass | `observe.ts:551`, `observe-views.ts:2374` |
| Forecast is explicitly non-settlement | Pass | `weather.ts:145-176` `FORECAST_ADVISORY_BASIS`, `assertForecastNotSettlementInput` |
| Price forecast changes an engine decision | **Advisory only** | no engine consumer of `ForecastSubmission` price beyond scoring; the agent uses it |

## Trace

- Tool/schema: forecast reads.
- Registration/availability: observe/field-work domains.
- Handler: `forecastWeatherWithConfidence`.
- Engine mutation: none directly; downstream work orders act on the agent's choice.
- Scheduler/Night caller: harvest planning is invoked from the work-order tool.
- Persisted state/invariants: work orders persist once created.
- Observation/alert: interval in observation.
- Ledger/NAV: through the work order the agent chooses.
- Source symbol: `src/farmbench/tools/registry-work-order-harvest.ts:220`
- Evidence class: source-verified

## What works

Weather intervals are consumed by real planning/advisory paths and are correctly barred from settlement, so they inform decisions without overriding physics.

## What is broken or missing for an AI agent

The price forecast has no automatic consumer: it is scored and shown, and only the agent translates it into a sale or contract. That is acceptable for an advisory signal but means "forecast changes a marketing decision" is agent-mediated, not engine-enforced.
