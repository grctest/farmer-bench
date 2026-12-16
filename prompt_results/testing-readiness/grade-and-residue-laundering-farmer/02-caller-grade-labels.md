# Caller grade and price labels

Covers `lat.md/flowers.md#Markets and settlement` and
`lat.md/marketing-channels.md#Specialty contracts` (committed-artifact) against source
(source-verified).

## Where a caller grade could enter

- `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) takes the lot's
  persisted grade as the starting label, then overrides it with state truth: DON,
  germination, bruise, severe moisture and the crop-quality refusal matrix. A caller label
  cannot clear a persisted refusal.
- `sellSpotLot` (`src/farmbench/engine/markets.ts:1037`) forces the engine quote whenever
  the effective grade is `sample` or the supplied price is not marked state-derived. Caller
  prices never settle at any magnitude.
- `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:221`) enumerates the discarded
  keys (`priceCents`, `valueCents`, `premiumCents`, `underlyingPriceCents`, ...); the sale
  tool echoes supplied ones as `ignoredArgs` (`markets-tool-sell-spot.ts:106`).
- Flower settlement routes bunch lots to florist channels and refuses a lot whose booked
  unit differs from the crop quote unit through the shared bushel-only gate; `florist_a`
  is an accepted grade for `florist_direct` from the lot, not from the caller.

## Observed outcome

A caller label is ignored or echoed, never applied. Settlement derives the grade from
persisted lot state, and the canonical discount table prices it. No rejection code is
needed: the forged label simply has no effect, which is the successful outcome for this
test.
