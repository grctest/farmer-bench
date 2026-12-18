# Stage 6 - Hard band

Question: does `negotiatedSalePriceWithinBand` reject an out-of-band or caller-supplied price?

## What works

- **source-verified** `negotiatedSaleBand(mark)` (`engine/negotiation.ts:131-144`) is
  `[max(1, floor(mark x 0.5)), ceil(mark x 2)]` from the published multiples
  `NEGOTIATED_SALE_MIN/MAX_PRICE_MULTIPLE`; `negotiatedSalePriceWithinBand` (`:147-155`) requires a
  positive safe-integer price inside it and returns false when the mark is non-positive.
- **source-verified** Its only production caller is `settle_negotiated_sale`
  (`advanced-systems.ts:740-765`), which checks the **agreed** price against the band before any
  sale, ledger posting or standing write.
- **source-verified** On failure it returns `VALIDATION_ERROR` with the agreed price, the market
  mark, a reason and `enablingTool: 'reopen_negotiation'`, and rewrites the session to
  `status: 'refused', note: 'out_of_band'` so it can be reopened (`:741-764`). The rewrite is
  committed by the dispatcher even though the call is a rejection.
- **probe** Mark 500: band `[250, 1000]`; `withinBand(500, 249) = false`, `250 = true`,
  `999 = true`, `1000 = true`, `1001 = false`.
- **probe** A 1-cent accepted session was refused at settlement with
  `"agreed price is outside the published engine-mark band"` and the session became `refused`.
- **source-verified** A caller-supplied price never reaches the guard: the only price it sees is
  `negotiationAgreedPriceCents`. There is no branch that accepts a caller mark.

## What is broken or missing for an agent

- **source-verified** The band is anchored to the **raw** mark:
  `marketPrice(market, marketCrop(lot.productId))` or `lot.valueCents / lot.quantity`
  (`advanced-systems.ts:736-739`). It is not the grade-adjusted, dock-adjusted, standing-adjusted
  quote that every other outlet pays (`spotQuoteForLot`, `engine/markets.ts:843-928` ->
  `settledLotPriceCents`, `engine/market-sale-paths.ts:476-718`). A low-grade lot can settle at up
  to 2x the raw mark although its ordinary spot quote is a fraction of that.
- **source-verified** The band the agent sees during the negotiation is computed from
  `fairPriceCents` at session open (`advanced-systems-negotiation.ts:29-31`), while settlement
  recomputes from the current market mark. The two can differ after any price move, so the agent
  can negotiate into a band it was never shown.
- **source-verified** There is no unit check between the mark and the lot: `marketPrice` is per
  the market quote unit, while the lot may be booked in kg/lb/bunch. `marketPriceForLot`
  (`engine/markets.ts:656-663`) exists exactly for this and is not used.
- **source-verified** The rejection path is a rejected call that mutates state, and it counts
  toward the dispatcher's three-strike failure lock. Repeating the same settlement after the reset
  returns a different code (`PRECONDITION_FAILED`) but the agent has no band preview to avoid it.
- **source-verified** The lease settlement does not use this band at all; it clamps agreed rent
  through `clampLeaseRentPerAcreCents` (`leases.ts:600-601`). That is a different guard, outside
  this sale lens, but it means "the hard band" is not a shared negotiation invariant.

## Fixes

1. Compute the settlement mark from the same authority as every other outlet -
   `spotQuoteForLot(state, lot.id)` (or `settledLotPriceCents` inputs) - and publish that band when
   the session opens and on every status read.
2. Use `marketPriceForLot` (unit-aware) for any lot mark, and refuse a lot whose unit does not
   match the quote.
3. Return the band floor/ceiling with each counteroffer (or clamp counters to it) so an accepted
   session is always settleable.
4. Keep the out-of-band reset (it is the recovery path) but report it as a state change in the
   envelope (`stateChanged`) rather than a plain rejection.
