# Stage 3 — Auction path (v4)

**Intended behavior (lat.md).** Auctions publish bid spreads and fees, cap them, and let net price—not caller-chosen economics—decide routing (`lat.md/livestock-systems.md#Movement, processing, and reportables`).

**Works now (v3 PA-2 closed).** `manageLivestockDepth action=auction` builds the fee schedule from `auctionFeeSchedule` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:304-311`) and calls `auctionSale` with engine-derived commission, yardage, published shrink and a catalog-derived reserve (`:342-358`). Caller `bidSpreadFraction` is clamped to `[0, AUCTION_BID_SPREAD_FRACTION]` (`:319-336`); all other economics keys land in `ignoredArgs` and actual charges appear in `appliedFees` (`:414-430`). Seed-1 probe with exploit arguments: `netCents: 341`, `appliedBidSpreadFraction: 0.16`, nominal 200 bps fees — the v3 12,240 c mint is gone. Standstill, quarantine and withdrawal blocks are enforced before the sale (`:223-260`).

**Broken / missing.** Auction fee/bid-spread mechanics still exist only on this path; processor and cull outlets have no comparable fee preview (DCR-08). No observation surfaces a fee preview before the sale (PA-6).

**Exact fixes.** Share one outlet-settlement seam and expose fee previews in `Observation.outlets`.
