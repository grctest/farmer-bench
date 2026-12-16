# Stage 9 — Auction and neighbours (`dads_place_240`)

Verdict: **Partially functional** [source-verified].

- Reserve from `LEASE_AUCTION_PRICING` with B+ multiplier 1.01, cap 0.032, cycle 0.6–1.4; bid gate compares engine reserve and neighbour bids; caller prices ignored.
- **Gap LAND-C (Medium)**: published rent can differ from the bid gate.
- Trace: `lease-engine.ts#engineReserveCentsPerAcre`, `land-auctions.ts#bid_on_land_auction`.
