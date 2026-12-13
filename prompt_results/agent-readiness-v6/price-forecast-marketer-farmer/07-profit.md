# Stage 7 - Profit

**Verdict: Cost paths are source-supported; the persona's edge has no economic channel (PFM-02), and persona economics are not verifiable without a run.**

Information spend is posted (advice visits, sensors, subscriptions), sale proceeds settle from persisted lot truth, and NAV includes inventory, receivables, cash and debt. What is missing is any path from forecast accuracy to a decision or settlement: the calibration report is read by the agent and by observation, but nothing pays for being right.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Effective | information costs post | `payCash` in advice/sensor/subscription handlers (`info-advice.ts`, `info-economy.ts:383-400`) | source-verified |
| Effective | advice can move a sale quote only inside the cap | `ADVICE_SALE_PRICE_CAP_BPS` (`markets-tool-sell-spot.ts` advice stage) | source-verified |
| Effective | accuracy feeds no settlement | no consumer of `forecastSubmissions` beyond readouts (grep) | source-verified |
| Effective | plan coherence feeds no settlement | `evaluateMarketingPlan` is a readout (`marketing-plan.ts:256-328`) | source-verified |
| Settled | sale price, freight, dockage, queue | `settledLotPriceCents`, `inspectionDefectReveal`, `elevatorQueueCost` | source-verified |
| Settled | cash/receivables/NAV | `postLedgerEntry`, `sellSpotLot`, `scoreFarmRun` | source-verified |
| Reconcile | accurate vs inaccurate vs no-information | not measured (PFM-08) | not re-probed |
| Runtime | seed-42 P&L | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Advice spend is real and bounded | source cost + owner hours (`info-advice.ts:490-500`) | source-verified |
| Forecast accuracy changes only readouts | `forecastCalibrationReport` consumers (`info-economy.ts`, `info-value.ts`, `observe.ts`) | source-verified |
| Marketing plan grade is coherence only | `evaluateMarketingPlan` (`marketing-plan.ts:286-316`) | source-verified |
| A validity lane exists but is a proxy | `validity/persona-lanes.ts:108` (`forecast.forecastCalibrationReport via state-derived close`) | source-verified |
| Profit for this persona is unestablished | no run | not re-probed |

## Gaps

- **PFM-02 (Medium):** forecast accuracy has no cash, standing, market or advice consumer, so the persona's stated edge cannot pay. Fix (design): attach a bounded, documented consequence to calibration - for example buyer/analyst standing or a price-signal quality band for future advice - or state explicitly that forecasts are a scoring-style exercise rather than an economic edge.
- **PFM-08 remains open as an evidence gap:** a fixed-seed lane comparing accurate versus inaccurate forecasts sold on a report day cannot be run in this batch.
- Economic result: **not verifiable**. Neither seed 1 profitability nor generic reference profitability would establish this persona's viability.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
