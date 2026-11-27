# Stage 7 — Profit

## Stage verdict

Not verifiable. Information spend, sale price, freight/queue/dockage, receivables, cash and NAV reconcile in current source, but forecast accuracy and plan coherence never reach settlement, so no accurate-vs-inaccurate-vs-no-information economics can be demonstrated without a runtime run.

## Scope

Reconcile information spend, forecast/plan records, actual sale price, freight/queue/dockage, receivables, cash and NAV across accurate, inaccurate and no-information controls; separate timing support from persona economics.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Info/market/logistics tool entries. | source-verified |
| Provider schema / fallback / aliases | Fallback schemas for info/market args. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Info/market invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan`; `#forecastCalibrationReport`. | source-verified |
| Scheduler / Night caller | Night rhythm/settlement passes. | source-verified |
| Persisted state / invariants | Ledger, receivables, inventory; `assertStateInvariants`. | source-verified |
| Observation | `get_value_of_information`, `get_forecast_calibration`. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` — no calibration/coherence consumer. | source-verified |

## Positive path

A well-timed sale captures a report-day price move into cash and NAV; information costs are posted once.

## Negative / guard path

Forecast accuracy does not change the quote or settlement, so an inaccurate forecaster is not penalized by the model; no runtime control comparison exists.

## Evidence labels

Committed artifacts report seed 1 unprofitable with flagged seeds verified bidirectionally; no timing-specific band (committed-artifact / historical).

## Citations

`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan`, `#forecastCalibrationReport`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## Stage findings

- **PFM-08 — High (design) — not verifiable:** persona profitability cannot be established in a source-only audit.
