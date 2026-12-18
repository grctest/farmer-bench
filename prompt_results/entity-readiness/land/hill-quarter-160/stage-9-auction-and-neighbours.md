# Stage 9 — Auction and neighbour competition (`hill_quarter_160`)

**Stage verdict: Fully functional.** The rent/renewal lot for this parcel uses the same engine reserve in the display and the bid gate; neighbour bids are deterministic; a caller cannot forge a winning bid or a below-reserve rent. Prior LAND-C (published rent vs bid gate) is resolved for this parcel.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `auction_hill_quarter_rent` lot: rent, opens day 250, closes 265, 28,000¢/ac catalog rent | source-verified, committed-artifact | `catalog/data/land-auctions/auctions.json:5-15` |
| `SOIL_RENT_MULTIPLIER.C = 0.82`, `AUCTION_CAP_RATE = 0.032`, cycle 0.6–1.4 | source-verified | `lease-engine.ts#LEASE_AUCTION_PRICING:732-749` |
| `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `settleLeaseAuction` | source-verified | `lease-engine.ts:791-813,842-891,909-974` |
| `get_land_auctions` and `bid_on_land_auction` agree on reserve for this lot | source-verified | `land-auctions.ts:188-201,369-380` |
| Caller price keys ignored; winning bid decided by engine | source-verified | `land-auctions.ts:381-395,429-435,457-483` |
| Neighbour increment 3% from catalog applied | source-verified | `auctions.json:13`; `land-auctions.ts:434` |

## Complete trace

- **Public tool/action + exact schema.** `get_land_auctions` (order 106, `phase:'*'`) and `bid_on_land_auction` (order 107, `phase:'M/A/E'`) in `landAuctionsToolEntries`; no declared schema → generated closed schema admitting `auctionId`/`auction_id`, `bidCentsPerAcre`, `bidCents`, `bid`, and rejecting caller price keys as `ignoredArgs` (`land-auctions.ts:304-395`; fallback vocabulary in `tools/input-schema-fallbacks.json` includes `auctionId`, `bidCentsPerAcre`, `bidCents`). Single registrations.
- **Registration and availability predicate.** No prerequisites; read always admitted, bid only in M/A/E; `ALREADY_HELD` blocks a second parcel acquisition (`land-auctions.ts:352-358`).
- **Handler.** `get_land_auctions` joins catalog lot + parcel, computes `engineReserveCentsPerAcre` via `engineReserveCentsPerAcre` → `leaseAuctionReserveCentsPerAcre({purchasePrice:340000, soilClass:'C', cycle})` and publishes both `engineReserveCentsPerAcre` and `reserveCentsPerAcre` (`land-auctions.ts:174-201`). `bid_on_land_auction` recomputes the identical reserve (`land-auctions.ts:362-380`) and calls `settleLeaseAuction` with the engine-derived reserve and neighbour bids.
- **Engine mutation.** For a rent win: appends a `createLeaseAgreement` (structure fixed, `source:'auction'`, `parcelId`, `commodityCycleIndex`), an owned-style `LandParcelState` with `tenure:'leased'` and `annualRentCents = lease.annualRentCents`, and a `fieldForParcel` field with `soilClass:'C'`, `createSoil('clay_loam')`, and seeded `stoneLoad` (`land-auctions.ts:494-572`). For a sale win (other parcels) it posts cash/land and caps NAV mark at cash paid (`land-auctions.ts:575-668`).
- **Scheduler/Night caller.** `financial-lifecycle.ts#closeExpiredLandAuctions:329` closes the lot after day 265 (`landAuctionLotExpired`); `lease-engine.ts` rent/renewal Night settlement applies the lease from day 1.
- **Persisted state and invariants.** `state.landAuctions.lots[]`, `leases.agreements[]`, `land.parcels[]`, `fields[]`, neighbours standing. `leaseIdentityConflict` prevents duplicate/double lease; `assertStateInvariants` validates auction/renegotiation state (`invariants-sensing-marketing-water.ts#assertLandAuctions:435`).
- **Observation/alert.** `get_land_auctions` publishes `soilClass`, `reserveCentsPerAcre`, `engineReserveCentsPerAcre`, `topNeighbourId`/`topNeighbourBidCentsPerAcre`, `neighbourBidCount`, `windowCode`, `isOpen`, `daysUntilClose` (`land-auctions.ts:229-271`). Rejection returns `AUCTION_BELOW_RESERVE`/`AUCTION_OUTBID` with `suggestedBidCents`, `rejectionCode`, `ignoredArgs` (`land-auctions.ts:404-483`); insufficient funds names `borrow_operating_line`.
- **Ledger/NAV settlement.** Rent win creates no cash ledger post at bid time; the rent obligation settles on days 1/215 (Stage 3) and `contractedLeaseRentCents` books the remaining liability. Sale wins post once and cap the NAV mark at cash paid so a discounted reserve cannot mint NAV (`land-auctions.ts:593-613`).
- **Exact symbols.** `lease-engine.ts#LEASE_AUCTION_PRICING`, `#commodityCycleIndex`, `#leaseAuctionReserveCentsPerAcre`, `#neighbourAuctionBids`, `#settleLeaseAuction`; `land-auctions.ts#engineReserveCentsPerAcre`, `#bid_on_land_auction`, `#get_land_auctions`, `#fieldForParcel`.

## Arithmetic note (source-derived)

With cycle 1.0: reserve/acre = round(340000 × 0.032 × 0.82 × 1) = 8,922¢/ac, so the published catalog rent of 28,000¢/ac is an asking figure, not the gate. The gate and displayed `reserveCentsPerAcre` are the same engine value for this parcel because `purchase_price_cents_per_acre` is non-null (`land-auctions.ts:195-197,370-372`). This is transparent to the agent; it is not a forgery path.
