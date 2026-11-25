# Stage 4 — Neighbour bids

Neighbour bids are deterministic and genuinely feed sealed-bid clearing, but they are deterministic from neighbour identity and standing rather than the run seed, and they are never published before the agent commits its bid. The persona cannot inspect the competition it is supposed to outbid.

## What works

- `neighbourAuctionBids` (`src/farmbench/engine/lease-engine.ts:638-687`) blends standing (0.88–1.08), distance (0.97–1.04), a stable per-neighbour appetite (0.9–1.08 via `stableUnitInterval`, `:625-632`), the cycle factor and the lot's `neighbour_bid_increment_pct`, then sorts by bid descending. It is bounded and deterministic. [[lat.md/simulation#Determinism]]
- Its only production caller is `settleLeaseAuction` (`:718-725`), which uses the top neighbour bid as the OUTBID threshold and as `clearingBidCentsPerAcre` (`:726-768`). The bid handler forwards neighbour standing/distance/kind from state (`src/farmbench/tools/registry/land-auctions.ts:346-358`).
- Outbid results return `topNeighbourId`, `topNeighbourBidCentsPerAcre` and the full bid list in data (`:380-404`), so the agent learns the competition **after** a failed bid.

## What is broken or missing for an AI agent

- **F-02:** the read tool never calls `neighbourAuctionBids`; `get_land_auctions` returns only the engine reserve and days-to-close (`land-auctions.ts:183-193`), so there is no `projectedNeighbourBids` to size a sealed bid.
- Seed independence: `stableUnitInterval(neighbour.id)` means the same bids on seeds 1, 2 and 3; the persona's seed-addressed competition premise is false.
- Neighbour standing is static opening state (`src/farmbench/engine/scenario.ts:474`) and wins do not move it (F-06), so competition cannot be influenced through this loop.

## How to fix

1. Add `projectedNeighbourBids` and `topNeighbourBidCentsPerAcre` to `get_land_auctions` using the exact clearing inputs, and assert projected == clearing in a test.
2. If seed-dependent competition is wanted, derive appetite from a dedicated seed-addressed RNG stream rather than the neighbour id.
3. Move standing on auction wins/losses so the agent can model competition dynamically.

## Evidence

`src/farmbench/engine/lease-engine.ts:625-632,638-687,705-770`; `src/farmbench/tools/registry/land-auctions.ts:346-358,380-404`; `src/farmbench/engine/scenario.ts:474`. [[lat.md/simulation#Determinism]] Probe unavailable (EIO), see F-09.
