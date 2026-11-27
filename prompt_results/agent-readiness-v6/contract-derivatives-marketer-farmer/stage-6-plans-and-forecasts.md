# Stage 6: Plans and forecasts — contract-derivatives-marketer-farmer

## Stage verdict

Partially functional (records and replay scoring real; advisory only — source-verified)

## Scope

`record_marketing_plan`/`get_marketing_plan`/`submit_forecast`/`get_forecast_calibration`, `manage_markets action=enable`; plan coherence, dated forecasts, replayed close scoring and one-time report-day effects.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `record_marketing_plan`, `submit_forecast`, `get_forecast_calibration` (`info-economy`, `*`) and `manage_markets action=enable` (`M/A/E`) | source-verified |
| Provider schema / fallback / aliases | Handlers read plan/crop/subject/variable/targetYearIndex/targetDay/value/p10/p90; price subjects validated by `isPriceForecastSubject` | source-verified |
| Dispatcher validation | Dispatcher phase/schema/idempotency apply; malformed intervals return `VALIDATION_ERROR` | source-verified |
| Handler | `info-economy.ts#submit_forecast` → `createForecastSubmission`; `marketing-plan.ts#createMarketingPlanRecord#evaluateMarketingPlan` | source-verified |
| Engine mutation | Forecasts persist as dated submissions; `advanceMarketRhythmNight` applies due report steps once to market prices, not to farm physics | source-verified |
| Scheduler / Night caller | `advanceMarketRhythmNight` is called from `finance-system.ts`; `appliedReports` persists in `extendedSystems.marketRhythm` | source-verified |
| Persisted state / invariants | Submission ids `FC-<year>-<day>-<n>` unique; `appliedReports` prevents a second report step | source-verified |
| Observation / alert | `get_forecast_calibration` and `buildObservation.marketReport` expose accuracy and applied reports | source-verified |
| Ledger / NAV / scoring | No direct cash posting from a forecast or plan; report steps change later `marketPrice`, which changes sale cash via normal outlets | source-verified |

## Positive path

Submitting a price forecast for corn records a dated submission against replayed nightly closes; enabling market rhythm produces a bounded report-day step exactly once and `get_forecast_calibration` scores the error.

## Negative / guard path

A forecast with a non-crop subject or inverted p10/p90 is rejected; forecasts never change inventory, yield or price directly; `projectResistanceTrajectory` remains advisory-only (L-35-4).

## Exact source citations

- src/farmbench/tools/registry/info-economy.ts#submit_forecast#get_forecast_calibration
- src/farmbench/engine/marketing-plan.ts#createForecastSubmission#evaluateMarketingPlan
- src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight
- src/farmbench/engine/pests.ts#projectResistanceTrajectory

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **L-35-4 (Low)** — Resistance projection has no live caller.
