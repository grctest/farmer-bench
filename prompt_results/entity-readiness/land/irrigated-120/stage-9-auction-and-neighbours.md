# Stage 9 — Auction and neighbour competition

**Stage verdict: Partially functional.** The reserve/math/neighbour path is live and rejects forged or below-reserve bids; the displayed catalog rent disagrees with the actual gate (F5), and the lease window is too late for in-horizon production (F4).

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Source-verified; no runtime probe.

## Complete trace

- **Public tools / schema:** `get_land_auctions` (leases, `*`, 106) and `bid_on_land_auction` (leases, M/A/E, 107); fallback schema keys for `bid_on_land_auction` include `auctionId`, `bid`, `bidCents`, `bidCentsPerAcre`; caller `priceCents`/`purchasePriceCents`/`salePriceCents` are echoed in `ignoredArgs`.
- **Registration / availability:** single entries in `landAuctionsToolEntries`; `bid_on_land_auction` checks the auction window (`AUCTION_NOT_OPEN`/`AUCTION_CLOSED`), refuses won/withdrawn lots (`AUCTION_CLOSED`) and already-held parcels (`ALREADY_HELD`).
- **Engine / constants:** `lease-engine.ts#LEASE_AUCTION_PRICING` (732) publishes `commodityCycleMin 0.6`, `commodityCycleMax 1.4`, `auctionCapRate 0.032`, `soilRentMultiplier {A+:1.12, A:1.07, B+:1.01, B:0.96, C:0.82}`; `#commodityCycleIndex` (756) bounds market ratios; `#leaseAuctionReserveCentsPerAcre` (791) computes `max(1, round(pricePerAcre × capRate × soil × cycle))`; `#neighbourAuctionBids` (842) seeds deterministic standing/distance bids; `#settleLeaseAuction` (909) picks the clearing bid and reason.
- **Handler / state-derivation:** `bid_on_land_auction` recomputes `engineReservePerAcre` from the catalog purchase price and soil class (`land-auctions.ts:362–368`), uses it as the rent gate when the parcel has a purchase price, and refuses bids below it (`AUCTION_BELOW_RESERVE`, `BID_BELOW_ENGINE_RESERVE`, 404–422, 457–483). Winning bids create a lease (rent), a parcel + field and a recorded won lot; sale wins book closing costs and cap NAV mark at cash paid (`land-auctions.ts:589–600`). Caller-supplied price keys are ignored; no caller can forge a win or a below-reserve rent.
- **Readout parity:** `get_land_auctions` publishes `engineReserveCentsPerAcre` and `reserveCentsPerAcre` from the same `engineReserveCentsPerAcre` helper (174–201) plus neighbour bid preview — the bid gate is now disclosed (LAND-C resolved). Residual: `rentCentsPerAcre: 28000` from the catalog row differs from the soil/cycle reserve (≈24,384 at cycle 1) without an advisory label (F5).
- **Persisted state / invariants:** `state.landAuctions.lots/renegotiations`, `state.land.parcels`, `state.leases.agreements`, `state.fields` (field from `fieldForParcel`, missing `parcelFeatures` — F1); `assertSensingMarketingWaterState` bounds auction state.
- **Observation / recovery:** a below-reserve or outbid result returns `suggestedBidCents`, `engineQuoteCentsPerAcre`, `reserveCentsPerAcre` and specific rejection codes; `get_land_auctions` shows `windowCode`, `isOpen`, `daysUntilClose` and `topNeighbourBidCentsPerAcre`.

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| Reserve inputs and A+ 1.12 multiplier published | `lease-engine.ts#LEASE_AUCTION_PRICING` | source-verified |
| Same reserve in read and bid gate; below-reserve refused | `land-auctions.ts:174–201,362–422`; `lease-engine.ts#settleLeaseAuction` | source-verified |
| Neighbour bids deterministic and state-derived | `lease-engine.ts#neighbourAuctionBids` | source-verified |
| Catalog rent vs gate divergence | `land-auctions/auctions.json:53–63`; `land-auctions.ts:186–201` | source-verified (F5) |
| Day-250 window precludes in-horizon crop | `auctions.json:53–63` | source-verified (F4) |

**Findings:** F4 (Medium), F5 (Low), F1 (High, field from auction win).
