# Stages 5-6 - Sealed-bid clearing and caller price

## Stage 5 - Sealed-bid clearing
`settleLeaseAuction`: is the winning bid posted to cash and the lease/parcel
state changed?

| Gate | Evidence | Class |
|---|---|---|
| Clearing rule | first-price sealed bid: win if `agentBid >= reserve` and `agentBid >= topNeighbour` (`lease-engine.ts:911-951`) | source-verified |
| Called by tool | `land-auctions.ts:369-375` | source-verified |
| Rent win | appends lease, parcel (leased), field (`land-auctions.ts:431-506`) | source-verified |
| Sale win | cash gate, ledger post, parcel (owned), field (`land-auctions.ts:509-595`) | source-verified |
| Cash posted | `postLedgerEntry` land debit / cash credit (`land-auctions.ts:531-543`); cash balance refreshed (`:548-551`) | source-verified |
| Lot marked won | `{ ...lotBase, status: 'won' }` (`land-auctions.ts:478-487,566-575`) | source-verified |
| Already held | `ALREADY_HELD` (`land-auctions.ts:290-296`) | source-verified |
| Window gate | `AUCTION_NOT_OPEN` / `AUCTION_CLOSED` (`land-auctions.ts:73-81,264-279`) | source-verified |

**Result: fully functional.** Both rent and sale branches mutate the parcel,
field and auction lot state and post cash (sale) or create the lease (rent).

Unit nuance (LA-3): `bidCents` is per-acre for rent (`annualRentCentsPerAcre:
bidCents`, `:453`) but total cents for a sale (`priceCents = bidCents`, `:509`).

## Stage 6 - Caller price
Attempt a caller-supplied price; confirm the engine-derived quote is
authoritative and the caller price is rejected.

| Gate | Evidence | Class |
|---|---|---|
| Price-like args | `priceCents`, `purchasePriceCents`, `salePriceCents` collected into `ignoredArgs` (`land-auctions.ts:317-321`) | source-verified |
| Echoed | returned in `data.ignoredArgs` on success and failure (`land-auctions.ts:359,417,503,592`) | source-verified |
| Bid is the only price lever | `bidCents`/`bidCentsPerAcre`/`bid` (`land-auctions.ts:322-330`) | source-verified |
| Reserve is engine-owned for rent | `land-auctions.ts:307-309` | source-verified |
| Below reserve rejected | `AUCTION_BELOW_RESERVE` with `BID_BELOW_ENGINE_RESERVE` (`land-auctions.ts:346-362`) | source-verified |

**Result: fully functional.** Caller price aliases are ignored and disclosed;
the reserve and neighbour terms are engine-owned.
