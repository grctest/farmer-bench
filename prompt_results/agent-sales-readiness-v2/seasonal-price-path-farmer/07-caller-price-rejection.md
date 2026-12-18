# Stage 7 — Caller-price rejection: does a forged price lose to the engine quote?

## What the docs promise

`lat.md/events-markets.md#Markets and prices`: `sellSpotLot` settles a
caller-supplied price at the authoritative grade-adjusted quote unless the
caller marks it as engine-derived, and sample-grade lots always settle at the
engine quote. `lat.md/tool-domains.md#Ignored argument policy`: every declared
argument is honoured, echoed, or rejected; no argument is silently ignored.
`lat.md/compliance-trade.md#Perception schemas and observation`: caller price
keys are filtered from provider schemas.

## What the code does

Three independent layers:

1. **Provider schema filter.** `input-schema-fallbacks.ts#fallbackArgKeysFor`
   removes `REJECTED_PRICE_ARG_KEYS` (the union of
   `markets.ts#IGNORED_SALE_PRICE_ARGS`, livestock product-price aliases and
   finished-good aliases) unless the tool genuinely reads the key in
   `PRICE_ARGS_USED_BY_TOOL`.
2. **Tool handler.** `markets-tool-sell-spot.ts#attemptedSpotPriceArgs` matches
   `IGNORED_SALE_PRICE_ARGS`; a present price key returns
   `INVALID_SALE` with `rejectionCode: 'CALLER_PRICING_IGNORED'`,
   `ignoredArgs` and `reason: 'spot price is engine-controlled'` before any
   inventory or cash mutation.
3. **Engine settlement.** `markets.ts#sellSpotLot` computes
   `spotQuoteForLot` and uses it unless `priceIsStateDerived` is true (and the
   grade is not `sample`). Default is `false`, so a direct caller price never
   settles.

The elevator path has the same policy: `logistics.ts` reads caller
`priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` into local variables but
settles from `marketPriceCents`/`settledLotPriceCents`.

## Probe result (`--seed 1`)

`probes/probe-spot-sale.ts`:

```
callerPriceRejection: {
  code: "INVALID_SALE",
  rejectedPriceArgs: ["priceCents"],
  cashUnchanged: true
}
settledSale: { priceCentsPerUnit: 460, grossRevenueCents: 46000 }
engineDirectCallerPrice: {
  callerPriceCents: 999999,
  settledRevenueCents: 46000,
  settledGrossCents: 46000
}
```

## Verdict

**Pass.** A forged price is rejected at the tool, and even a direct engine call
with a 999,999c price settles at the 460c authoritative quote.

## Notes

- `priceIsStateDerived = true` is passed only by engine-owned callers
  (`sell_spot` after its canonical quote, direct channels, limit fills, forward
  delivery), so the escape hatch is not agent-reachable with a value.
- Legacy key aliases (`price`, `price_cents`, `salePriceCents`, `valueCents`,
  `markCents`, …) are all in `IGNORED_SALE_PRICE_ARGS`.
