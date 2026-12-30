# 07 — Caller-price rejection

## Question

Is any caller-supplied bid price rejected in favour of the engine-derived
quote?

## Source trace

- **Spot sale:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
  computes `attemptedSpotPriceArgs(input)` over
  `IGNORED_SALE_PRICE_ARGS` and returns
  `code:'INVALID_SALE', rejectionCode:'CALLER_PRICING_IGNORED'` with
  `ignoredArgs` before any quote or ledger work. It does **not** silently use
  the caller's price.
- **Settlement engine:** `src/farmbench/engine/markets.ts#sellSpotLot` accepts
  a `priceCentsPerUnit` but only uses it when `priceIsStateDerived === true`
  (or a persisted engine quote resolves). For an ordinary lot, the
  authoritative `spotQuoteForLot` price wins; `sample`-grade lots always price
  at the engine quote.
- **Limit order:** `place_limit_order`'s `priceCents` is explicitly a
  *crossing threshold* (`amountCents`), not a settlement price. The Night
  executor passes `quoteCents` (from `spotQuoteForLot`) to `sellSpotLot` with
  `priceIsStateDerived = true`; the fill notice reports
  `at the authoritative spot quote <quote>c (limit <threshold>c)`.
- **Observation and other sale rails:** `settle_elevator` ignores
  `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` (documented in
  `lat.md/tool-catalog.md`); `submit_forecast`/`get_advice` only accept
  persisted signals, not caller price overrides.

## Fixed-seed probes (`--seed 1`, day 1 evening)

```
sell_spot {lot_id:'L-PROBE-CORN-2', crop:'corn', quantity:100, priceCents:9999}
  -> INVALID_SALE
     rejectionCode: 'CALLER_PRICING_IGNORED'
     ignoredArgs: ['priceCents']
     field: 'priceCents'
     reason: 'spot price is engine-controlled'
  cash unchanged (10,000,000)
```

Limit fill at a threshold below the quote:

```
place_limit_order {lot_id, quantity:300, priceCents:440} -> resting
Night fill -> 138,000c (300 x 460c), NOT 300 x 440c
```

The 460c engine quote settled, and the 440c threshold only triggered the fill.

## Assessment

**Passes.** Caller-supplied prices are rejected or ignored on every reachable
sale path; the engine quote is used for settlement. The limit threshold is
explicitly published as a threshold, and the fill shows the engine quote.

Evidence classes: `source-verified`, `runtime-probed`, `test-verified`
(`v6-markets-storage.test.ts` passing test "a cool dry lot keeps its grade and
a caller price mark stays ignored" is unrelated but exercises the same rail;
`market-rhythm.test.ts` lot-bound bid tests confirm the quote is engine-derived).

## Fix

No fix required for the core guarantee. Optional hardening: add a test that a
`place_limit_order` limit far above the quote never settles at the limit, and
echo `ignoredArgs` in the `place_limit_order` response when a caller passes
`bidCents`/`priceCentsPerBu` (currently these are only partially rejected).
