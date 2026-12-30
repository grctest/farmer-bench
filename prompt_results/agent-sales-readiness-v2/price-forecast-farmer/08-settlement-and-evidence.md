# 08 — Settlement and evidence

## Does a forecast change money or standing?

**No.** `submit_forecast` (`info-economy.ts:1272`) writes only:

- `extendedSystems.infoNetwork.forecastSubmissions`
- `state.forecasts`

It posts no ledger entry, so there is no cash, receivable or NAV mutation. No
buyer-standing function is called. A grep of `.forecasts` and
`forecastSubmissions` over `src/farmbench` shows only read/observation,
calibration, invariant and transcript callers — never `ledger.ts`,
`buyer-standing.ts`, `market-sale-paths.ts`, `marketing-contracts.ts` or
`market-advice.ts`.

## Runtime evidence (`--seed 1`)

Paired sessions (identical injected 100-bu corn lot, one with a price forecast
for target day 3, one without), both advanced to day 4 evening:

| Measure | Forecast session | No-forecast session |
|---|---|---|
| `sell_spot` data payload | identical | identical |
| Cash delta | 45,087¢ | 45,087¢ |
| Recorded day-3 close | 461 | 461 |
| `v6.forecast.count` | 1 | 0 |
| `v6.forecast.resolvedCount` | 0 | 0 |

A 10-day single-session probe also confirmed the calibration/observation chain
(close 472, verified 1, MAE 48, coverage 0) and that `get_value_of_information`
returns `actual: 472`.

## Why no full-year paired NAV run was needed

Because the call graph has no forecast consumer on any settlement or sale
path, a 365-day run cannot produce a forecast-driven NAV difference. The paired
same-day sale above exercises the only economic action available to this
persona (`sell_spot`) with and without a forecast and shows identical proceeds.
A full 365-day loop would only re-show the same equality at greater cost.

If a future change adds a forecast consumer to settlement, the verification
should be a paired full-year run on `--seed 1` comparing cash, receivables, NAV
and buyer standing between forecast-enabled and forecast-disabled arms.

## Observation and evidence quality

- `get_forecast_calibration` is a solid, deterministic evidence surface once the
  target close exists (MAE/RMSE/bias per variable; interval coverage).
- `state.forecasts` never resolves, so the observation's `v6.forecast`
  `resolvedCount` / `spreadPct` and `resolvedForecastOutcomes` stay empty and
  the horizon alert never clears (see
  [04-calibration.md](04-calibration.md)).
- The sales `marketing` slice is pruned under the 900-char budget when saleable
  lots exist, hiding the forecast interval at the sale moment (see
  [01-orientation.md](01-orientation.md)).

## Verdict for this lens

**Partial / not a forecast-driven sale.** The documented scoring loop is real
and observable; the forecast-to-settlement loop is absent. See
[findings-and-fixes.md](findings-and-fixes.md).
