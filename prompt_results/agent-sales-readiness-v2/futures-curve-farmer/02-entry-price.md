# Stage 2 - Entry price

**Stage question:** does `buy_futures` set the entry from the expiry-specific
curve (`futuresQuoteCents`) rather than spot?

## Design intent (docs)

- `lat.md/events-markets.md#Contracts and futures`: "the nightly mark uses the
  same term-structure quote as entry, so a same-instant round trip is flat";
  deferred quotes accrue carry; a past delivery day prices next year.
- `lat.md/marketing-channels.md`: every path prices from engine state.

## Evidence (source-verified)

`src/farmbench/tools/registry/markets.ts#buy_futures`:

1. resolves `quoteDeliveryDay` (`deliveryDay`, default `state.clock.day`) and
   `quoteExpiryYearIndex` (next year when the day is behind the clock);
2. falls back to today only when the day is not an integer in 1..365
   (`validQuoteDay`);
3. prices `entryPrice = futuresQuoteCents(market, crop, validQuoteDay, clock.day, clock.yearIndex, quoteExpiryYearIndex)`
   and refuses `INVALID_HEDGE` when the quote is not positive;
4. sets `notional = round(quantityBu * entryPrice)`, `margin = round(notional * FUTURES_INITIAL_MARGIN_RATE)`
   (8%), charges `exchangeFeeCents(notional)` (1 bp, min 1c), and requires cash;
5. validates `deliveryDay` again, allocates an id, and stores
   `FuturesPosition { expiryDay: deliveryDay, expiryYearIndex: ..., entryPriceCents: entryPrice, marginCents }`;
6. posts margin (debit `margin`, credit `cash`) and the once-keyed exchange fee,
   then returns `quoteSource: 'engine-term-structure'` and `spotPriceCents`.

`src/farmbench/engine/markets.ts#futuresQuoteCents` is the entry authority:
`spot x (expiry seasonal factor / current seasonal factor) x (1 + 0.6 bps/day x daysToExpiry)`,
with `daysToExpiry` computed from the delivery year (a past day promotes to
next year). On the as-of day the quote equals spot exactly.

**Chain:** `marketsToolEntries` -> `TOOL_REGISTRY` -> `dispatcher#invokeTool`
-> `buy_futures.invoke` -> `futuresQuoteCents`.

## What works

- Entry is the expiry-specific term quote, not spot, whenever the delivery day
  differs from today; the stored expiry is the same day that priced it.
- Margin and fee are derived from the engine notional; cash is really debited.
- A caller cannot pass the entry price (see stage 7).

## What is broken or missing

- **FC-08:** the default `deliveryDay` is today, so a hedge with no explicit
  delivery day is a same-day contract: expiry quote equals spot, carry zero,
  fee paid. The description does not advertise the argument.
- **FC-08:** the schema advertises `crop_id`/`cropId`, but the handler reads
  only `crop`; `crop_id: 'corn'` returns `INVALID_HEDGE` without an
  `ignoredArgs` hint.
- **FC-01:** the position id allocated here is count-based.
- Minor error priority: an invalid `deliveryDay` is validated *after* the
  cash check, and `quoteExpiryYearIndex` is derived from the unvalidated day,
  so an invalid day can surface as `INSUFFICIENT_FUNDS` first.

## Fixed-seed evidence (committed-artifact)

`docs/reference/scripted-year-baseline.json` records the seed-1
`futures_options_settlement` mechanic: `buy_futures {crop:'corn', qty:100,
side:'long', deliveryDay:200}` followed by `close_position`, both `OK`;
`ledgerBalanced: true`, `targetValueFlowCents: 3572`, `profitCents: -3`. This
confirms the entry/exit path runs and settles, but because it closes in the
same session it cannot demonstrate carry (FC-12).

## Fixes

1. Require or defer the default delivery day, and document it (FC-08).
2. Accept `cropId` as an alias in the handler (FC-08).
3. Validate the delivery day before quoting/cash checks.
4. Allocate ids from a persisted sequence (FC-01).
