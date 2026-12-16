# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied curve price rejected in favour of the engine
quote?

## What the source shows

- `buy_futures` reads no price argument; `entryPrice` is `futuresQuoteCents`.
- `close_position` uses `futuresMarkPriceCents`.
- `get_futures_curve` computes rows from `futuresQuoteCents`; `deliveryDays` is
  the only caller input and it selects rows, not prices.
- Settlement and maintenance use the same mark helper.
- `IGNORED_SALE_PRICE_ARGS` covers price-like keys on sale tools.

## Verdict

**Works.** The caller chooses expiry and quantity only.

## Evidence

Source-verified: `tools/registry/markets.ts` (`buy_futures`, `close_position`),
`tools/registry/quotes.ts#quotesToolEntries`, `engine/markets.ts#futuresQuoteCents`.
