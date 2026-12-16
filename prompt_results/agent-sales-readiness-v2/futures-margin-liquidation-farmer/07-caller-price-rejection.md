# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied entry or mark price rejected in favour of the
engine close?

## What the source shows

- `buy_futures` takes no price argument: `entryPrice = futuresQuoteCents(market,
  crop, deliveryDay, day, yearIndex, expiryYearIndex)`; the handler returns
  `quoteSource: 'engine-term-structure'` and the spot for disclosure.
- `close_position` computes `exitPrice = futuresMarkPriceCents(...)`; no caller
  mark is read.
- `settleExpiredFutures` and `enforceFuturesMaintenance` use the same mark
  helper.
- `deposit_futures_margin` takes an amount (a deposit, not a price) and
  re-derives the mark/floor to decide whether the call is cured.
- `IGNORED_SALE_PRICE_ARGS` covers price-like keys on sale tools.

## Verdict

**Works.** The agent chooses size, side and expiry; it cannot choose the price.

## Evidence

Source-verified: `tools/registry/markets.ts` (`buy_futures`, `close_position`),
`engine/markets.ts#futuresQuoteCents`, `#futuresMarkPriceCents`.
