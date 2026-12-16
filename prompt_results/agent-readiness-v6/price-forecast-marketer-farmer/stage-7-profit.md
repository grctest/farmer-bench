# Stage 7 - Profit

Verdict: **Not verifiable**. Evidence class: **source-verified arithmetic**; economic claim not established.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | All inputs of the persona (information, forecast, plan, timing, sale) are registered (stages 1-6). |
| Reachable | pass | A correct agent can buy information, submit forecasts, follow reports and sell lots. |
| Executed | pass | The paths mutate and settle as traced. |
| Effective | **fail** | The persona's edge - forecast accuracy - changes no production, price or settlement variable. `forecastCalibrationReport` is read only for display; calibration is not consumed by `sell_spot`, contracts or scoring. |
| Observable / recoverable | pass | Calibration and plan grades are visible to the agent. |
| Settled / durable | partial | Sale settlement is durable, but there is no settlement of forecast performance. |
| Repeatable / economical | **not established** | No fixed-seed lane compares accurate vs inaccurate forecasts sold on a report day (PFM-08). A source-only audit cannot show that this persona out-earns a no-information control. |

## Reconciliation

- Information spend: sensor/subscription fees debit cash (stage 2); advice-driven price moves are capped by `ADVICE_SALE_PRICE_CAP_BPS`.
- Forecast/plan records: free, never settle (stages 3-4).
- Actual sale price: `settledLotPriceCents` / `spotQuoteForLot`, independent of forecast accuracy.
- Freight/queue/dockage: settled through haul/elevator paths.
- Receivables, cash, NAV: posted once by market Night; NAV counts them, not forecasts.

## Result

- Technical support: **partial** - the loop runs, but the forecast-to-decision link and a retention crash block it.
- Economic viability: **not established**. Nothing in current source makes an accurate forecaster richer than an inaccurate one; the only economic link is the capped advice signal.
