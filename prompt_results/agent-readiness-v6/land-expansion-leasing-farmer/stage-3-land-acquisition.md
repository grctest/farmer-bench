# Stage 3 — Land acquisition

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_land_auctions`/`bid_on_land_auction` (`land-auctions.ts`), `buy_land`/`sell_land` (`leases.ts`) — one entry each (source-verified) |
| Reachable | Pass | Auction open/close windows, catalog parcels, cash, no prior holding (source-verified) |
| Executed | Pass | `bid_on_land_auction` derives engine reserve and competitor bids; `buy_land` posts cash and materializes parcel/field (source-verified) |
| Effective | Pass | `parcelClosingCostsCents`, `parcelCapitalGainCents`, `parcelSaleQuoteCents` engine-derived; caller sale-price args ignored (`leases.ts` sell_land `ignoredArgs`) (source-verified) |
| Observable/recoverable | Pass | `AUCTION_CLOSED`, `ALREADY_HELD`, `CROP_STAND_BLOCKS_SALE`, `SALE_REQUIRES_LIEN_RELEASE` with enabling tools (source-verified) |
| Settled/durable | Pass | `assertLand` (`invariants.ts:1363`) checks parcel ids/acres; `computeDetailedNav` land bucket (source-verified) |
| Repeatable/economical | Pass | A sold parcel can be re-bought at auction only if it re-enters the catalog cycle (source-verified) |

## Trace

`bid_on_land_auction` (`tools/registry/land-auctions.ts`) rejects caller `priceCents`/`purchasePriceCents`/`salePriceCents` as `ignoredArgs`, computes `engineReserveCentsPerAcre` and deterministic neighbour bids, and on a win adds a lease/parcel/field (rent) or buys the parcel for cash. `buy_land` materializes a plantable field and supports a one-time starting-lease buyout. `sell_land` uses `held.marketValueCents` state basis, posts `debit cash + professional_fees / credit land + other_income` (balanced), and blocks on a growing crop or live lien. The internal `settleLeaseAuction` helper is not a public tool. No runtime probe was run.
