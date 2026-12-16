# Stage 3 — Premium constants

Question: are `MALTING_PREMIUM_CENTS_PER_BU` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU` consumed by a
payment?

## What works

- **source-verified** `MALTING_PREMIUM_CENTS_PER_BU = 150` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40`
  (`src/farmbench/engine/market-sale-paths.ts:721-722`).
- **source-verified** The elevator outlet consumes both: `contractPriceCents: price + 150`,
  `feedPriceCents: max(1, price - 40)` passed to `maltingBarleySettlementCents`, and the resulting
  `maltingRevenue / paidQuantity` replaces the per-unit price that `sellSpotLot` settles
  (`src/farmbench/tools/registry/logistics.ts:1828-1848`).
- **source-verified** The specialty outlet consumes the same settlement helper for a contracted
  malting lot (`markets-specialty.ts:1470-1530`).
- **source-verified** The feed discount is clamped by `MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` (40), so
  the published 40 is exactly the cap (`specialty-contracts.ts:518`).

## What is broken

- **source-verified** The premium is flat 150 c/bu for any accepted lot: the protein-proximity
  `valueFactor` from `maltingBarleyQuality` is not part of the settlement price, so an 11% protein lot
  and a 12.4% lot pay the same premium.
- **source-verified** The feed discount is capped at exactly the published value, so it can never be
  larger even if a caller passes a bigger discount.

Fix: scale the malting premium by the quality value factor (bounded), and report the applied premium line on the ticket.
