# Stage 9 — Auction and neighbour competition

**Stage verdict: Fully functional** (source-verified). `river_bottom_80` has a rent auction whose reserve, neighbour bids and win gate agree between the public read and bid tools; caller-supplied winning bids or below-reserve rents are refused. Pricing constants are now published, resolving the prior LAND-C / L-01 leads.

## Persona / evidence

Seed `1`, standard ruleset/opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | `get_land_auctions` (order 106, `*`) / `bid_on_land_auction` (order 107, `M/A/E`) | Generated schemas; bid required alternatives `auctionId`/`auction_id` and `bidCents`/`bidCentsPerAcre`/`bid` | Same `engineReserveCentsPerAcre` helper in both; bid checks window, lot status, held parcel, reserve, neighbour bids | `tools/registry/land-auctions.ts:120–480`; `registry.ts#REQUIRED_TOOL_ARGS:535–538`; `docs/reference/tools/leases-8.json` | source-verified + committed-artifact |
| Reachable | catalog lot `auction_river_bottom_rent` | parcel `river_bottom_80`, kind `rent`, days 250–265, opening 26,000¢, reserve 28,000¢, rent 28,000¢/ac, neighbour increment 3% | Inside 365-day horizon; `bid_on_land_auction` window `OK` in days 250–265 | `catalog/data/land-auctions/auctions.json:41–50`; `land-auctions.ts#auctionWindowCode` (71–80) | committed-artifact + source-verified |
| Executed | reserve math | `leaseAuctionReserveCentsPerAcre(purchasePrice, soilClass, cycle)` uses cap rate 0.032, soil multiplier A 1.07, cycle clamp 0.6–1.4 | For `river_bottom_80`: 520,000 × 0.032 × 1.07 × cycle ≈ 17,804 × cycle ¢/acre (bounded ≥1); displayed as `engineReserveCentsPerAcre` and `reserveCentsPerAcre` | `engine/lease-engine.ts#LEASE_AUCTION_PRICING` (732–749), `#leaseAuctionReserveCentsPerAcre` (790–813); `land-auctions.ts#engineReserveCentsPerAcre` (93–115) | source-verified |
| Executed | neighbour bids / clearing | `neighbourAuctionBids` deterministic by standing/distance/appetite/cycle; `settleLeaseAuction` refuses below-reserve, then outbid | Agent's bid must beat top neighbour to win; caller cannot forge neighbour bid or clearing price | `lease-engine.ts#neighbourAuctionBids` (842–891), `#settleLeaseAuction` (909–974); `land-auctions.ts:423–479` | source-verified |
| Effective | trust boundary | `priceCents`/`purchasePriceCents`/`salePriceCents` echoed in `ignoredArgs`; `reserveCents`, `reserveCentsPerAcre`, `engineQuoteCentsPerAcre`, `suggestedBidCents`, `rejectionCode` disclosed on refusal | No caller-controlled reserve, bid clearing or soil multiplier | `land-auctions.ts:381–385, 404–421` | source-verified |
| Observable | auction read | `get_land_auctions` publishes `soilClass`, `parcelFeatures`, `floodRisk`, engine quote, top neighbour, `windowCode`, `isOpen`, `daysUntilClose` | The rent lot is open only in its window; refusals are non-destructive | `land-auctions.ts:167–272` | source-verified |
| Settled | win | Rent win creates lease + leased parcel + field, records lot `won`; sale win posts cash/closing and owned parcel | No immediate rent cash at bid; installments settle on days 1/215 via `leaseRentNight` | `land-auctions.ts:494–573, 575–666`; `finance/obligations-night.ts#leaseRentNight` | source-verified |
| Invariant | lease identity | `leaseIdentityConflict` before adding a lease; `nextLeaseSequenceId` for default id; `ALREADY_HELD` if parcel already held | Duplicate ids and double leases fail closed | `lease-engine.ts#leaseIdentityConflict` (186–216); `land-auctions.ts:352–358, 497–511` | source-verified |

## Complete trace

- **Constants:** `LEASE_AUCTION_PRICING` publishes `commodityCycleMin 0.6`, `commodityCycleMax 1.4`, `auctionCapRate 0.032` and `soilRentMultiplier { 'A+':1.12, A:1.07, 'B+':1.01, B:0.96, C:0.82 }`. The formerly private constants are now readable by audit/reads — prior L-01 resolved.
- **Read/bid parity:** `get_land_auctions` and `bid_on_land_auction` both call `engineReserveCentsPerAcre`, which forwards to `leaseAuctionReserveCentsPerAcre` for a parcel with a purchase price. For `river_bottom_80` the rent gate is that engine reserve; the catalog `rent_cents_per_acre: 28000` is disclosed separately as `rentCentsPerAcre`. Both tools publish `reserveCentsPerAcre`, `engineQuoteCentsPerAcre`, neighbour preview and window; a below-reserve bid returns `AUCTION_BELOW_RESERVE` with `suggestedBidCents: reserveCents` and `BID_BELOW_ENGINE_RESERVE`. Prior LAND-C resolved.
- **Win path:** `settleLeaseAuction` refuses `BELOW_RESERVE` then `OUTBID`; the clearing bid is `max(agent bid, top neighbour bid)`. A rent win creates a fixed lease through `createLeaseAgreement` (identity gate), a leased parcel and a field, and marks the lot `won` — all synchronous, with no hidden state. The field created here is the one that drops `parcelFeatures` (RB-01).
- **Trust boundary:** caller price keys are collected into `ignoredArgs`; reserve, soil multiplier and cycle come from state/catalog. A caller cannot forge a winning bid, a below-reserve rent, or a different soil class.

## Findings for this stage

None. LAND-C and L-01 are resolved in current source. The only related caveat is RB-01 (the auction-created field lacks `flood_risk`), recorded in stage 2.
