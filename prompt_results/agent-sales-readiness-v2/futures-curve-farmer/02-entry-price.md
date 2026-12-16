# Stage 2 — Entry price

**Question:** does `buy_futures` set the entry from the expiry-specific curve
(`futuresQuoteCents`) rather than spot?

## What the source shows

`src/farmbench/tools/registry/markets.ts` `buy_futures`:

- reads `deliveryDay` (default today), resolves `quoteExpiryYearIndex`
  (next year if the delivery day is behind today),
- computes `entryPrice = futuresQuoteCents(market, marketCrop, validQuoteDay,
  state.clock.day, state.clock.yearIndex, quoteExpiryYearIndex)`,
- refuses with `INVALID_HEDGE` when the quote is not positive,
- returns `quoteSource: 'engine-term-structure'` and `spotPriceCents` for
  comparison.

`src/farmbench/engine/markets.ts#futuresQuoteCents` is the same quote authority
`futuresMarkPriceCents` and `get_futures_curve` use.

## Verdict

**Works.** Entry is the expiry quote, and the spot is disclosed separately so
the basis is observable.

## Evidence

Source-verified: `tools/registry/markets.ts` (`buy_futures`),
`engine/markets.ts#futuresQuoteCents`.
