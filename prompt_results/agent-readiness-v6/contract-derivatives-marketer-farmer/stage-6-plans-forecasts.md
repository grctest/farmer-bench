# Stage 6 - Plans and forecasts

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Tool | Phase | Registration | Engine |
|---|---|---|---|
| `record_marketing_plan` | `*` | `src/farmbench/tools/registry/info-economy.ts:1064` | `createMarketingPlanRecord` (`src/farmbench/engine/marketing-plan.ts`) |
| `get_marketing_plan` | `*` | `info-economy.ts:1133` | `evaluateMarketingPlan` (`marketing-plan.ts`) |
| `submit_forecast` | `*` | `info-economy.ts:1158` | `createForecastSubmission` (`marketing-plan.ts`) |
| `get_forecast_calibration` | `*` | `info-economy.ts:1331` | replayed market-close scoring |
| `manage_markets action=enable` | `M/A/E` | `src/farmbench/tools/registry/market-rhythm.ts:48-76` | `enableMarketRhythm` |
| report-day Night | - | `src/farmbench/engine/market-rhythm.ts:195-245` | `advanceMarketRhythmNight` |

## Traced behavior

- **Plan coherence:** `createMarketingPlanRecord` stores a dated plan and
  `evaluateMarketingPlan` scores it against actual positions/contracts - a
  record, not a price.
- **Forecast submissions:** dated records; `get_forecast_calibration` replays
  the market closes to score accuracy - it does not feed prices.
- **Forecasts cannot alter farm physics:** no caller of `createForecastSubmission`
  writes to soil, weather or prices (grep of `marketing-plan.ts` callers shows
  only the info-economy tools).
- **One-time report-day Night effects:** `advanceMarketRhythmNight` filters
  reports already in `appliedReports` keyed `${report.id}@${yearIndex}` and
  records the close (`market-rhythm.ts:195-245`), so a report reprices the
  market at most once per crop year even across year boundaries.
- **Opt-in:** `enableMarketRhythm` is required before report effects apply
  (`market-rhythm.ts:200` early return).

## Stage verdict

**Fully functional (source-verified).** Plans and forecasts are informational records, and report-day effects are once-per-year and opt-in.
