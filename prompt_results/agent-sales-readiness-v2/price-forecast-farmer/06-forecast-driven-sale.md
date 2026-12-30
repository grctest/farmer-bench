# 06 — Forecast-driven sale

## Core finding

A price forecast never reaches an executed sale. The complete consumer set of
`forecastSubmissions` and `state.forecasts` is read-only:

| Symbol | Live consumers | Effect on sales/settlement |
|---|---|---|
| `extendedSystems.infoNetwork.forecastSubmissions` | `info-economy.ts` (`submit_forecast`, `get_forecast_calibration`), `info-value.ts` (`get_value_of_information`) | scoring/readout only |
| `state.forecasts` | `observe.ts` (`v6.forecast`), `observe-views.ts` (`sales.marketing.forecasts`), `observe-alerts.ts` (horizon alert, `resolvedForecastOutcomes`), `dispatcher-transcript.ts` (delta probe), invariants | observation only |

No ledger post, receivable, NAV line or buyer-standing delta reads either seam.

## The live spot sale path does not reference forecasts

`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
(line 123) prices a sale from the engine market quote (`marketPrice`, line
~270) and, if supplied, an **advice** signal through
`adviceSaleDecision(state, signalRef, ...)` (line ~178). Advice signals come
from the `get_advice` / paid analyst loop
(`src/farmbench/engine/market-advice.ts`), not from submitted forecasts. A
forecast id passed as `signalRef` is rejected as `NOT_FOUND` / `UNKNOWN_ID`
(seed-1 probe below). `place_limit_order`
(`src/farmbench/tools/registry/markets.ts:473`) has no forecast input either.
`set_marketing_plan` target prices are explicitly intent records
(`lat.md/marketing-channels.md#Marketing plans`: "Plans are intent records, not
settlement authority").

## Runtime probe (`--seed 1`, paired sessions)

Two identical runs were created with an injected 100-bu `corn` lot
(`US No. 2`). Session A submitted a price forecast (520, p10 480, p90 560,
target day 3); session B did not. Both advanced to day 4 evening.

- Recorded day-3 corn close: 461 for both sessions.
- `sell_spot` payload on both: **byte-identical**
  (`SELL_DATA_IDENTICAL: true`).
- Cash delta on both: **45,087 cents**.

So the forecast produced no different sale price, cash, receivable, NAV or
buyer-standing outcome.

## Existing persona-lane scope confirms the endpoint

`src/farmbench/validity/persona-lanes.ts` defines
`v6-price-forecast-timing-farmer` with the seam
`forecast.forecastCalibrationReport via state-derived close`. The lane's
economic target is the calibration report, not sale proceeds, which matches the
current implementation but not the "forecast-driven selling" persona in this
audit.

## What a real forecast-driven sale would need

The system has the pieces for a timing decision but no link:

- **Option A (scope honest):** document the forecast loop as calibration-only
  and remove "forecast-driven sale" from the persona expectations. This is the
  smallest change and matches current code and docs.
- **Option B (live link):** let a forecast seed an executable timing rail, e.g.
  extend `place_limit_order` to accept a `forecastRef` for a crop, derive a
  bounded limit price from p10/value (stamped to the persisted order), and let
  the existing Night `settleLimitOrdersNight` settle it. That gives a
  forecast-conditional sale whose fill is decided by the engine and whose
  proceeds land in cash. A simpler variant is to apply a bounded, published
  multiplier to `settleLimitOrdersNight` when a fresh persisted price forecast
  crosses the limit; the cap should mirror `ADVICE_SALE_PRICE_CAP_BPS`.
- **Minimum observability fix (regardless of A/B):** keep the sales
  `marketing` slice (see [01-orientation.md](01-orientation.md)) so the agent
  can actually see its forecast interval beside the lot at the sale moment.

## Severity

**High** for this lens: the persona's central economic action
("selling when the forecast favours a later or earlier date") has no settlement
consequence beyond the agent's own choice of when to call `sell_spot`. See
[findings-and-fixes.md](findings-and-fixes.md) F-01.
