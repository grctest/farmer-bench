# Stage 9 — Auction and neighbours (`river_bottom_80`)

Verdict: **Partially functional** [source-verified].

- Reserve uses `LEASE_AUCTION_PRICING` (`AUCTION_CAP_RATE` 0.032, commodity cycle 0.6–1.4, soil multiplier A 1.07); `bid_on_land_auction` compares the bid against the engine reserve and neighbour bids, and caller price args are ignored.
- **Gap LAND-C (Medium)**: for rent lots the published rent can differ from the reserve the bid must clear (prompt HP-02).
- Trace: `src/farmbench/engine/lease-engine.ts#engineReserveCentsPerAcre`, `tools/registry/land-auctions.ts#bid_on_land_auction`.
