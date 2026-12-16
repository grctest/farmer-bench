# Stage 9 — Auction and neighbours (`hill_quarter_160`)

Verdict: **Partially functional** [source-verified].

- Reserve from `LEASE_AUCTION_PRICING` with soil multiplier C 0.82, cap rate 0.032, cycle 0.6–1.4; bid gate compares engine reserve and neighbour bids; caller price args ignored.
- **Gap LAND-C (Medium)**: a rent lot can publish a rent that is not the bid gate.
- Trace: `lease-engine.ts#engineReserveCentsPerAcre`, `land-auctions.ts#bid_on_land_auction`.
