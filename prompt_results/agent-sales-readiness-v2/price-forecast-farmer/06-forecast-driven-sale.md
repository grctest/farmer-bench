# Stage 6 — Forecast-driven sale

**Question:** can the agent act on its forecast and realize a different sale price?

**Docs read:** `lat.md/marketing-channels.md#Marketing plans` ("Intent is recorded and
forecast accuracy measured through marketing plans and forecast submissions … Plans are
intent records, not settlement authority"), `lat.md/validity.md` (no forecast-driven sale
verification exists), `lat.md/events-markets.md#Contracts and futures`.

## What works

- The agent can *manually* time a sale: wait for a later evening (the spot price changes
  each close), or park a limit order. `place_limit_order`
  (`src/farmbench/tools/registry/markets.ts`, line 378) writes a scheduled
  `limit_order` item; `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`
  fills it at the engine quote when the Night close crosses the limit and settles real
  cash and inventory (lines 1684–1829). A forecast-using agent can therefore choose a
  limit from its own forecast; nothing stops it.
- The marketing plan records target prices per crop
  (`MarketingPlanCrop.targetPriceCentsPerUnit`,
  `src/farmbench/engine/info-state.ts`, line 116) and is graded for coherence
  (`evaluateMarketingPlan`, `marketing-plan.ts`, lines 257–329).

## What is broken or missing for an AI agent

1. **No system bridge from a forecast to a sale.** A search of `src/farmbench` for
   `forecastSubmissions`/`ForecastSubmission` finds engine consumers only in
   `marketing-plan.ts` (calibration); `state.forecasts` is read only by observation and
   invariants. `sell_spot` reads no forecast: its only information input is a delivered
   analyst `signalRef` (`markets-tool-sell-spot.ts`, lines 154–172), resolved by
   `src/farmbench/engine/market-advice.ts#adviceSaleDecision` and capped at
   `ADVICE_SALE_PRICE_CAP_BPS = 100` (1%). Limit orders read no forecast either: the
   limit is whatever the agent typed (`item.amountCents`, line 1731).
2. **Marketing-plan target prices are inert.** `targetPriceCentsPerUnit` is validated,
   stored and projected (`info-records.ts#toMarketingPlanState`, line 137) but read by no
   sale, limit-order or scheduler path. There is no "execute plan" tool.
3. **Forecast accuracy pays nothing.** `evaluateMarketingPlan` does not read forecast
   accuracy, there is no reputation/standing/price reward for calibration, and no
   opportunity lever recommends a forecast. The only priced information input is paid
   advice.
4. **The interval is not usable as a decision band.** The record exposes `p10`/`p90`, but
   no tool derives a sell window, a stop, or a limit from them; the agent must do all of
   that outside the system.
5. **The one real bridge is undocumented and incidental.** `settleLimitOrdersNight`
   fills at the Night close, which is exactly the value a price forecast predicts, but
   neither the limit-order description nor the forecast tool mentions the pairing, and
   no data links an order to the forecast that motivated it.

## How to fix

Pick one of two honest designs:

- **(a) Make forecasts a bounded decision input** like advice: mint a state-derived
  `signalRef` from a delivered price forecast (with `capBps` ≤ the advice cap, a
  freshness window and subject matching), accept it in `sell_spot`, `place_limit_order`
  and HTA/basis rails, and memo the applied forecast in the settlement.
- **(b) Keep forecasts scoring-only and say so everywhere:** add "no settlement
  authority" to the `submit_forecast` description, remove the forecast-driven persona
  claims, and stop presenting marketing plan target prices as if they could execute.
  Add a `forecast_limit_order` tool that accepts a forecast id and derives the limit from
  `p50` (bounded by `p10`/`p90`) so the bridge is explicit rather than incidental.

Either way, register a forecast lever in `PROFIT_OPPORTUNITIES` so a text-only agent can
discover the loop.
