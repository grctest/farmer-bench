# 07 · Caller-price rejection — forged price vs engine quote

**Verdict: PASS at `sell_spot`; PARITY HOLE at the Night limit outlet (F-02)** `[source-verified]`

## `sell_spot` (hard rejection)

Any of `IGNORED_SALE_PRICE_ARGS` (`priceCents`, `price`, `price_cents`,
`priceCentsPerUnit`, `salePriceCents`, `premiumCents`, `underlyingPriceCents`,
`markCents`, … `engine/markets.ts:125-137`) present in the input returns
`INVALID_SALE` / `CALLER_PRICING_IGNORED` **before any cash moves**, echoing the
attempted field (`tools/registry/markets-tool-sell-spot.ts:223-235`). No quote is
read from the caller anywhere in the handler; destination/buyer overrides are
listed in `ignoredArgs` on success (`:769-774,861`).

## Engine-level cap (all `sellSpotLot` outlets)

`sellSpotLot` recomputes `spotQuoteForLot` (grade + buyer standing from state,
`markets.ts:729-799`) and settles at the passed price only if
`price ≤ 2 × authoritative`; above that, or for sample-grade lots, it settles at
the authoritative quote (`markets.ts:861-879`). An unpriced crop throws
`UNPRICED_CROP` — "caller price cannot settle a sale" (`markets.ts:867-871`).

## The hole: rejection is a cap, not equality

Within 2× of authoritative, a passed-in price *is* the settlement price. Public
tools pass engine-computed prices, so this is safe there — except the Night limit
executor, which passes the **raw ungraded close** `marketPrice(...)` as the fill
price (`engine/market-system.ts:1579,1631-1642`). For a discounted/book-capped lot
that raw close is routinely ≤2× authoritative, so limit fills pay the raw close —
more than `sell_spot` pays for the same lot on the same day. That is F-02 (HIGH).

## Other outlets checked

- `settle_elevator`: caller `priceCentsPerBu/basis/premium` read then ignored in
  favour of realized market price; lot pricing via `settledLotPriceCents`, cash
  reconciled to the ticket or the call fails closed
  (`tools/registry/logistics.ts:1541-1549,1707-1741,1920-1929`).
- `sell_direct`: base = live `marketPrice` (or finished-good register), premium
  from catalog channel, then `settledLotPriceCents` book cap applies
  (`tools/registry/market-channels.ts:1030-1089`).
- Co-op: `spotQuoteForLot` + ≤2% channel premium (`tools/registry/community.ts:652-674`).
- Specialty `settle_specialty_contract`: caller price recorded in `ignoredArgs`,
  price from `settledLotPriceCents` (`tools/registry/markets-specialty.ts:1330-1354`).
- Futures: entry from `futuresQuoteCents`, exit from `futuresMarkPriceCents`;
  caller price keys are never read (`tools/registry/markets.ts:959-966,1092-1097`).
- Schema layer: `input-schema-fallbacks.ts:356-368` whitelists genuinely-read
  price keys per tool (`place_limit_order: ['priceCents']` is the threshold, see
  audit 03); sale tools get no caller-price key.

## Lat contract

"a forged quote cannot move cash" (`lat.md/events-markets.md:3`) — true at the
tool boundary; F-02 is an engine-internal parity defect, not a forgery vector.
