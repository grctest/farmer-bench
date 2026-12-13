# Stage 7 - No-mint invariant

Question: compare cash, receivables, inventory and NAV; is there any transition where cash appears without a matching asset leaving?

## Evidence chain

- Spot settlement: `sellSpotLot` consumes inventory with `consumeInventoryQuantity` (`src/farmbench/engine/markets.ts:1052`) and posts `cash` debit / `crop_sales` credit for the same revenue (`:1054-1101`). `consumeInventoryQuantity` is the single inventory decrement.
- Friction and queue costs post separate `cash` credits (`markets-tool-sell-spot.ts:786-826`; queue block after), so net cash = gross revenue - friction - queue.
- No-mint guards elsewhere: `assertSaleAmounts` (`markets.ts`) rejects negative/non-finite/unsafe amounts; `paidQuantity <= quantity` (`:979-987`); `cashCents` must stay a safe integer (`:1049-1051`).
- Caller price is replaced by the quote unless state-derived (`:1031-1038`); the sell_spot handler rejects raw price args (stage 3).

## What works

On the standard spot path, cash rises only as inventory leaves and the ledger balances: no path was found where a caller assertion alone raises cash. Drying fees reduce cash and debit `storage`, so they cannot mint either.

## What is broken or missing

- **The invariant is enforced by caller discipline at the `priceIsStateDerived` boundary.** Any caller passing `true` with a price above the quote creates excess cash relative to the quote; the negotiated sale allows up to 2x the engine mark by design (`negotiation.ts:111-127`), and `authoritativePriceCentsPerUnit` can replace the quote entirely (stage 4). These are bounded or state-persisted, but they are not "engine quote only".
- There is no ledger-vs-NAV invariant in the sale path asserting `Δcash <= Δinventory value + Δreceivables`; the balanced ledger entry ensures accounting balance, not economic no-mint.
- Inventory is decremented by quantity, and the lot's book value is not compared with the settled price; a high quote can pay far more than the book value (legitimate market gain, but indistinguishable from a mint without the quote provenance).

## Agent impact

The agent cannot mint on spot, but cannot prove it either; the evidence is the quote function, not a runtime assertion.

## Fix

Add a settlement assertion that the applied price equals `spotQuoteForLot` (or a persisted contract/negotiation price within the published band) and that `revenue <= filledQuantity * appliedPrice + fees`; stamp the price source on the ledger memo (`quote`, `contract`, `negotiation`, `ticket`).
