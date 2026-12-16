# Stage 6 - Plans and forecasts

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `record_marketing_plan`, `get_marketing_plan`, `submit_forecast`, `get_forecast_calibration`, `manage_markets` registered |
| Reachable | Pass |
| Executed | Pass (source) |
| Effective | Pass (source) - plans are intent records, forecasts scored against realized closes |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) - bounded plan/forecast records |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Plan is bounded (15 crops, 1,000 note chars) | `src/farmbench/engine/marketing-plan.ts#MARKETING_PLAN_MAX_CROPS`, `#MARKETING_PLAN_NOTES_LIMIT` | SV |
| Plan is scored, not settled | `#evaluateMarketingPlan` | SV |
| Forecasts are validated per variable | `#createForecastSubmission`, `#isPriceForecastSubject` | SV |
| Calibration uses realized closes only | `#forecastCalibrationReport`; `src/farmbench/engine/markets.ts#recordMarketClose` | SV |
| Report days apply once | `src/farmbench/engine/market-rhythm.ts#appliedReports` marker, `#advanceMarketRhythmNight` | SV |
| Report notices are bounded | `#appendBoundedMarketNotices`, `#MARKET_NOTICE_DAILY_LIMIT` | SV |

## Trace

- Tools: plan/forecast/enable.
- Availability: none.
- Handler mutation: plan/forecast records, rhythm stamp.
- Night: report-day price steps.
- Persisted state: plans, forecasts, applied reports.
- Observation: latest signal, plan evaluation.
- Ledger/NAV: none.
- Rejection/recovery: past dates, invalid ranges.

## Notes

Forecasts never alter farm physics; pending forecasts are reported, not guessed.
