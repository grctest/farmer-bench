# Stage 7 - Caller-price rejection: is a caller-supplied spike price rejected in favour of the engine quote?

Design references: `lat.md/events-markets.md#Markets and prices` (a forged
quote cannot move cash) and `lat.md/tools.md#Tool contracts and perception`.

## The two layers

**Tool layer.**
`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
collects `attemptedSpotPriceArgs(input)` from
`src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (`priceCents`,
`price`, `price_cents`, `priceCentsPerUnit`, `price_per_unit`, `salePriceCents`,
`valueCents`, `lotValueCents`, `premiumCents`, `underlyingPriceCents`,
`markCents`, ...) and returns `INVALID_SALE` with
`rejectionCode: 'CALLER_PRICING_IGNORED'` before any quote or ledger write.

**Settlement layer.**
`src/farmbench/engine/markets.ts#sellSpotLot` computes the authoritative quote
from state (`spotQuoteForLot`) and picks
`settlementPriceCents = effectiveGradeForLot(lot) === 'sample' ||
!priceIsStateDerived ? authoritativePriceCents : priceCentsPerUnit`
(lines 1032-1039). A caller price settles only when the caller asserts it was
state-derived, and a sample-grade lot always settles at the engine quote.

**Schema layer.**
`src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` unions
`IGNORED_SALE_PRICE_ARGS` with livestock/finished-good aliases, and
`#fallbackArgKeysFor` filters them out of provider-facing fallback schemas
unless the tool genuinely reads that price
(`#PRICE_ARGS_USED_BY_TOOL`, e.g. `place_limit_order.priceCents`).

## Probe result

Seed 1, evening day 2, armed spike, 100 bu corn lot:
`sell_spot {crop:'corn', quantity:1, lotId, priceCents:9999}` returned

```
INVALID_SALE
{"rejectionCode":"CALLER_PRICING_IGNORED","ignoredArgs":["priceCents"],
 "field":"priceCents","reason":"spot price is engine-controlled"}
```

while the plain call settled at the engine quote (462c plain / 610c spiked).
This stage passes.

## Nuances worth recording

1. **The tool itself marks its composed price state-derived.** `sell_spot`
   passes `priceIsStateDerived = true` with `effectivePrice = settled quote x
   (1 + certification premium) x advice multiplier`
   (`markets-tool-sell-spot.ts`, lines 691-719 and 769-785). Those terms are
   engine-derived from persisted records and a bounded advice signal (1% cap,
   `ADVICE_SALE_PRICE_CAP_BPS`), not caller numbers - but the literal market
   quote is not what settles, so the "engine quote" in the docs is really
   "engine quote plus bounded premiums".
2. **Limit orders legitimately take a caller price.**
   `place_limit_order` keeps `priceCents` (`PRICE_ARGS_USED_BY_TOOL`) because
   it is an order book, not a settlement. An agent can place a resting sell
   order at the spiked price; that is a different (and slower) way to try to
   capture the event, not a rejection hole.
3. **`sellSpot` (no lot) trusts its caller.** The no-lot branch
   (`markets-tool-sell-spot.ts`, line 759) calls
   `src/farmbench/engine/markets.ts#sellSpot` with `effectivePrice` directly.
   It is only reachable from this handler, and the handler rejects price args,
   so the chain is safe - but the engine function itself has no guard, so a
   future caller could mint a price.
4. **The fallback table and the actual validation schema disagree.**
   `fallbackArgKeysFor('sell_spot')` filters price keys, yet the validation
   schema installed for `sell_spot` (`src/farmbench/tools/registry.ts`,
   `fallbackInputSchema`/`aliasExpandedSchema`) still admits `priceCents`,
   `salePriceCents`, `valueCents` and hundreds of other handler keys. The
   handler rejection is what actually protects settlement. That is
   defence-in-depth working, but the schema is not the closed contract the docs
   describe.

## How to fix

- Keep the rejection; add a regression probe for every alias in
  `IGNORED_SALE_PRICE_ARGS` on `sell_spot`, `settle_elevator` and `sell_direct`.
- Give `src/farmbench/engine/markets.ts#sellSpot` the same
  `priceIsStateDerived` gate as `sellSpotLot` so the engine function is safe
  independent of its caller.
- Decide whether the tool-composed `effectivePrice` should be labelled
  `priceIsStateDerived` or a new `priceIsEngineComposed` so the contract is
  honest, and document the bounded premium stages in the `sell_spot`
  description.
