# 04 - Receivable truth

## Intent (docs)

`lat.md/marketing-channels.md#Forward contracts and collections`: settlement prices from
engine state; a caller floor is clamped. `lat.md/finance.md#Credit and debt`: balances are
projections of posted ledger entries, and a receivable is a real claim, not a caller mark.

## Source truth

- `ForwardMarketingContract.receivableCents` starts at 0 at signing
  (`src/farmbench/engine/marketing-contracts.ts:685-691`).
- At delivery (lines 1169, 1313-1315) it accumulates only `sale.revenueCents` from actual
  `sellSpotLot` settlements:
  `if (contract.type === 'deferred_pay') receivableCents += sale.revenueCents;`.
- The delivered price is `qualityAdjustedPriceCents(reputationBasePrice, lot.grade)` (lines
  1275-1278) and the sale passes `stateDerived: true` - never the caller floor.
- `src/farmbench/engine/state/invariants.ts` (lines 1770-1842) validates the receivable as a
  non-negative safe integer tied to deferred-pay status and zero when settled.
- The floor only affects the min-price fee and the settlement guarantee, both bounded by
  the clamp in `01-term-band-clamp.md`.

## Assessment

Pass. No path was found where `floorPriceCents` or `basisCents` becomes the receivable or
the cash paid for a delivered lot: the receivable is the sum of engine-priced sale revenue.
A forged floor cannot mint an impossible locked payable.
