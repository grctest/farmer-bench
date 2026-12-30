# 02 — Entry price

**Question:** does `buy_futures` set the entry from the expiry-specific curve
(`futuresQuoteCents`) rather than spot?

**Verdict:** **Working.** Entry is priced by `futuresQuoteCents` from the
requested delivery day's term structure; spot is reported only as `spotPriceCents`
for comparison, and caller-supplied prices cannot change the entry.

## Design intent

`lat.md/events-markets.md#Contracts and futures` says deferred quotes accrue
`FUTURES_CARRY_BPS_PER_DAY` (0.6 bps/day) and the quote equals spot on the expiry
day. `lat.md/marketing-channels.md` says every path prices from engine state and
a caller cannot set a payable price.

## Source trace

- `src/farmbench/tools/registry/markets.ts` — `buy_futures` (order 63):
  1. resolves `crop` and the bushel-only gate,
  2. reads `deliveryDay` (default `state.clock.day`), computes the delivery year
     (`deliveryDay < clock.day ? yearIndex + 1 : yearIndex`),
  3. calls `futuresQuoteCents(market, marketCrop, validQuoteDay,
     state.clock.day, state.clock.yearIndex, quoteExpiryYearIndex)` for
     `entryPrice`,
  4. rejects `entryPrice <= 0` as `INVALID_HEDGE`,
  5. derives `notional = round(qty * entryPrice)`, `marginCents` (8%) and
     `exchangeFeeCents(notional)`,
  6. posts margin and fee to the ledger and appends a `FuturesPosition` with
     `entryPriceCents: entryPrice`, `expiryDay: deliveryDay`, `expiryYearIndex`.
- `src/farmbench/engine/markets.ts#futuresQuoteCents` is the single quote
  authority (`spot * (expirySeason / currentSeason) * (1 + carry)`).

## Runtime evidence (seed 1, day 1)

From `probes/probe-futures-curve.seed1.ts`:

- `BUY_NEAR_FORGED_PRICE` — `buy_futures {crop:"corn", qty:5000, side:"short",
  deliveryDay:90, priceCentsPerBu:1, entryPriceCents:1}` returned
  `entryPriceCents: 470`, `spotPriceCents: 460`,
  `quoteSource: "engine-term-structure"`, `expiryDay: 90`,
  `expiryYearIndex: 0`. Cash fell 188,235c = 188,000 margin + 235 exchange fee.
- `BUY_DEFERRED` — a d180 short opened at `entryPriceCents: 458` against the same
  460c spot, proving the price depends on the expiry, not only on spot.
- The d90 and d180 quotes match the `get_futures_curve` rows exactly (470 / 458),
  so the read and the trade share one authority.
- The forged `priceCentsPerBu` / `entryPriceCents` did **not** appear in
  `ignoredArgs` (see F-05) but had zero effect on the settled entry.

## What works

- Entry is expiry-specific and engine-derived.
- `quoteSource` and `spotPriceCents` are returned, so an agent can see the curve
  premium (`470 - 460 = 10c/bu`) it just locked.
- Margin and fee are computed from the curve notional, not spot.

## What is broken or missing

- No bug found in pricing. The only gap is messaging: `priceCentsPerBu` and
  `entryPriceCents` are accepted in the generated schema and silently ignored
  without an `ignoredArgs` echo, unlike `priceCents`. An agent that sent them
  gets no confirmation they were discarded.

## Fixes

- Add `priceCentsPerBu` and `entryPriceCents` (plus snake forms) to
  `CALLER_ATTESTATION_ARG_KEYS` / `REJECTED_PRICE_ARG_KEYS` in
  `src/farmbench/runner/tool-validation.ts` so the dispatcher echoes them in
  `ignoredArgs` or rejects the call.
- Regression test: `buy_futures` with every price alias still settles at
  `futuresQuoteCents(...)` and reports each alias in `ignoredArgs`.

