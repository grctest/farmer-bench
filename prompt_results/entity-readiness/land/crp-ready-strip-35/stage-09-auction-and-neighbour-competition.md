# Stage — Auction and neighbour competition — CRP-ready strip 35 — Fully functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| SOIL_RENT_MULTIPLIER A+1.12 A1.07 B+1.01 B0.96 C0.82 | SV | `lease-engine.ts:648-652` | PASS |
| AUCTION_CAP_RATE=0.032, COMMODITY_CYCLE 0.6–1.4 | SV | `lease-engine.ts:644-646` | PASS |
| get_land_auctions and bid_on_land_auction share reserve/soil | SV | `land-auctions.ts:91-105,173-202,298-367` | PASS — same engineReserveCentsPerAcre |
| Caller cannot forge winning bid or below-reserve rent | SV | `land-auctions.ts:317-361 AUCTION_BELOW_RESERVE + ignoredArgs` | PASS |

## Complete trace

- **Tool**: `get_land_auctions` (registry/land-auctions.ts:121) and `bid_on_land_auction` (:234).
- **Schema**: auctionId, parcelId, bidCents/bidCentsPerAcre/bid aliases; price-forgery keys go to ignoredArgs.
- **Availability**: Auction lots are phase/date gated; `catalogLotStatus` publishes open/closed status.
- **Handler**: Engine reserve is recomputed from catalog price, soil class, acres and commodity cycle; `settleLeaseAuction` clears against neighbour bids.
- **Mutation**: Auction lot state and tenancy persist on a win; below-reserve rejections are non-destructive apart from the published auction-year/day marker.
- **Night**: Commodity cycle and neighbour standing update through market/neighbour systems.
- **State**: Auction lots persist; duplicate/identity guarded by lot ids.
- **Observation**: engineReserveCentsPerAcre, soilClass, parcelFeatures, daysUntilClose and suggestedBidCents disclosed.
- **Ledger**: Winning bid settles through the lease/rent or purchase posting path once.

## Open findings for this stage

- `L-01` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `tools/registry/leases.ts#buy_land / #sell_land`, `parcel-transfers.ts#revaluedLandQuoteCents / #parcelMinimumDownPaymentCents`, `lease-engine.ts`. No dispatcher probe, live provider, `bun test` or full suite was run.
