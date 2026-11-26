# Stage 09 — Auction and neighbour competition

Entity: **home place 40** (`home_place_40`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: F-04.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | leaseAuctionReserveCentsPerAcre uses AUCTION_CAP_RATE=0.032, COMMODITY_CYCLE 0.6-1.4, SOIL_RENT_MULTIPLIER table | `engine/lease-engine.ts (named symbols) l.639-713` | source-verified | PASS |
| 2 | neighbourAuctionBids deterministic and settleLeaseAuction enforced | `engine/lease-engine.ts#neighbourAuctionBids/#settleLeaseAuction` | source-verified | PASS |
| 3 | bid_on_land_auction uses engine reserve for rent lots | `tools/registry/land-auctions.ts#engineReserveCentsPerAcre/#bid_on_land_auction` | source-verified | PASS |
| 4 | Caller cannot forge below-reserve rent or winning bid | `tools/registry/land-auctions.ts l.328-343` | source-verified | PASS |
| 5 | Auction lot exists for this entity | `catalog/data/land-auctions/auctions.json` | committed-artifact + source-verified | SEE ENTITY NOTE |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: get_land_auctions/bid_on_land_auction in land-auctions.ts, domain leases.
2. Schema: REQUIRED_TOOL_ARGS requires auctionId and bid aliases; schemas admit bid/bidCents/bidCentsPerAcre.
3. Availability: lot must be open by opens_day/closes_day; held parcels return ALREADY_HELD.
4. Handler: bid handler derives reserve from catalog/engine, ignores caller price args, calls settleLeaseAuction.
5. Engine mutation: writes a lease (rent lot) or owned parcel + field (sale lot) and a won lot once.
6. Scheduler/Night: closeExpiredLandAuctions and nightly commodity cycle are available.
7. Observation: get_land_auctions lists lots, engineReserveCentsPerAcre and daysUntilClose.
8. Ledger/NAV: purchase posts land/cash once; rent adds contracted-rent liability.
9. Invariants: duplicate bids on a won lot are rejected (ALREADY_HELD/won status).

## Entity-specific notes

Entity auction note: No catalog auction lot exists for home_place_40; stage 9 engine is reachable only for other parcels.
Engine is correct; reachability depends on whether the catalog publishes a lot for the entity.

## Stage findings

- **F-04** (High) — Auction competition absent for four of six parcels

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
