# Stage 3 - Land acquisition

Auction, purchase and sale must enforce windows, engine reserves, closing costs, basis/gain and unique parcel/field ownership.

## Trace

- **Exposed.** `get_land_auctions`, `bid_on_land_auction`, `buy_land`, `sell_land`.
- **Reachable.** Auction lots come from the catalog with open/close days; `buy_land` requires a catalog parcel; `sell_land` requires a held parcel.
- **Executed.** `bid_on_land_auction` checks the window (`auctionWindowCode`), refuses an already-held parcel (`ALREADY_HELD`), derives the engine reserve from soil class, cycle and opening bid, refuses a bid below reserve (`AUCTION_BELOW_RESERVE` with `suggestedBidCents`), prices deterministic neighbour bids through `settleLeaseAuction`, and records the lot outcome. `buy_land` quotes engine price per acre plus `parcelClosingCostsCents`, requires the duplicate guard (`ALREADY_HELD` except a starting-lease buyout), enforces the LTV down-payment floor for financing, and materializes the parcel and a field with a new id.
- **Effective.** A sale win buys the parcel for cash; a rent/renewal win adds a lease, parcel and field. Caller price arguments are ignored and reported. `sell_land` quotes with `parcelSaleQuoteCents` and records `parcelCapitalGainCents`; liens on the parcel are settled.
- **Observable.** Responses publish reserve, engine quote, winner, clearing bid and next tools; refusals are specific and leave state unchanged.
- **Settled.** Purchase debits `land`/credits cash; a mortgage records a term loan; sale posts proceeds, basis and gain; NAV counts each parcel once.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Ledger/NAV | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Auction quote | `get_land_auctions` | handler | - | lots | - | [[src/farmbench/tools/registry/land-auctions.ts]] | source-verified |
| Auction bid | `bid_on_land_auction` | handler | lot outcome, parcel/field | `landAuctions.lots` | cash or lease | [[src/farmbench/tools/registry/land-auctions.ts]] | source-verified |
| Buy | `buy_land` | handler | parcel + field | `land.parcels`, `fields` | land debit | [[src/farmbench/tools/registry/leases.ts]] | source-verified |
| Closing | - | `parcelClosingCostsCents` | - | - | cash | [[src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents]] | source-verified |
| Sale | `sell_land` | handler | parcel removal | `land.parcels` | cash, basis, gain | [[src/farmbench/engine/parcel-transfers.ts#parcelSaleQuoteCents]], [[src/farmbench/engine/parcel-transfers.ts#parcelCapitalGainCents]] | source-verified |

## Result

**Fully functional.** Windows, reserves, fees, basis and duplicate ownership are engine-owned on all three paths. Not runtime-probed.
