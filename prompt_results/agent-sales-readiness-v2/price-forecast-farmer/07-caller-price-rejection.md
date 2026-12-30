# 07 — Caller-price rejection

## Sale prices are engine-controlled

`IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:221`) lists
`priceCents`, `price`, `price_cents`, `priceCentsPerUnit`, `salePriceCents`,
`valueCents`, `premiumCents`, `markCents` and aliases. The dispatcher and
`sellSpotToolEntries` enforce it:

- `attemptedSpotPriceArgs` (`markets-tool-sell-spot.ts` ~line 99) detects any
  supplied price key;
- the handler returns `INVALID_SALE` with
  `rejectionCode: 'CALLER_PRICING_IGNORED'` before any quote or ledger write
  (`markets-tool-sell-spot.ts` ~lines 238–252);
- the runner-level check uses `REJECTED_PRICE_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts:941`) and
  `PRICE_ARGS_USED_BY_TOOL` (`:972`) inside `runner/dispatcher.ts` (~line 166).

### Probe (`--seed 1`)

| Call | Result |
|---|---|
| `sell_spot { crop: 'corn', quantity: 1, price: 500000, priceCents: 500000 }` | `INVALID_SALE`, `rejectionCode: 'CALLER_PRICING_IGNORED'`, `ignoredArgs: ['priceCents','price']` |
| `sell_spot { crop: 'corn', quantity: 10, price: 1 }` | same rejection |
| `sell_spot { crop: 'corn', quantity: 1, forecastId: 'FC-0-1-1', signalRef: 'FC-0-1-1' }` | `VALIDATION_ERROR` (additional property `forecastId`) |
| `sell_spot { crop: 'corn', quantity: 10, signalRef: 'FC-0-1-1' }` | `NOT_FOUND` / raw `UNKNOWN_ID` — a forecast id is not an advice signal |

## Forecast actuals are engine-derived

The engine resolves the realized value, not the caller:

- `submit_forecast` rejects an `actual` field as an additional property at the
  dispatcher schema (`VALIDATION_ERROR`, seed-1 probe);
- `get_forecast_calibration` has no realized-value input; it calls
  `forecastCalibrationReport` with
  `cachedPriceResolver(state.market?.closeHistory)`
  (`info-economy.ts:1457–1461`);
- `get_value_of_information` resolves `actual` through
  `realizedMarketPriceCents(..., state.market?.closeHistory)`
  (`info-value.ts:118–132`).

A caller can supply its own *prediction* (that is the purpose of
`submit_forecast`) but cannot inject the comparator or move a sale price.

## Residual issue

`includeErrors` on `get_forecast_calibration` is advertised in the fallback
argument list but dropped from the provider read schema, so the agent gets
`VALIDATION_ERROR` when trying to request the full error list. See
[04-calibration.md](04-calibration.md) and
[findings-and-fixes.md](findings-and-fixes.md) F-05.
