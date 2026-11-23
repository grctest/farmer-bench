# Stage 4 — Neighbour bids

`neighbourAuctionBids` is live, deterministic and genuinely consumed by sealed-bid clearing — the suspected "advisory noise" reading is only half right. What fails the agent is observability and the meaning of "deterministic": the bids are stable because they hash the neighbour id, standing, distance and cycle, **not** because of the run seed, so seed 1 and seed 2 produce identical bids. The agent cannot see them before submitting its own bid.

## What works

- `neighbourAuctionBids` is defined at `src/farmbench/engine/lease-engine.ts:638-687`. It filters out non-farm neighbours (`:656-659`), combines standing, distance, a stable appetite term and the cycle into a per-neighbour cents/acre bid (`:661-679`), sorts highest-first with a deterministic id tiebreak (`:682-686`), and validates its inputs (`:644-654`). [[lat.md/events-markets#Supply shocks and competitors]]
- Determinism is deliberate and tested: `stableUnitInterval` hashes the neighbour id with a fixed multiplier (`lease-engine.ts:625-632`), and `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:80-108` asserts two calls return equal arrays and that a town neighbour is excluded.
- The bids are **not** dead code: the sole production caller is `settleLeaseAuction` (`src/farmbench/engine/lease-engine.ts:718-725`), which takes the top bid, computes `clearingBidCentsPerAcre = max(agentBid, topNeighbourBid)` (`:726-732`), and returns `OUTBID` when the agent bid is below the top neighbour (`:745-759`).
- That result is the one the tool uses: `src/farmbench/tools/registry/land-auctions.ts:263-275` passes the agent's bid, neighbour standing/distance/kind and the catalog increment (3% rent / 5% sale, `src/farmbench/catalog/data/land-auctions/auctions.json:13,25`) into `settleLeaseAuction`, and the tool writes `currentBidCents = clearingBidCentsPerAcre` and `currentBidder` from the result (`:282-285`). [[lat.md/land-water#Leases]]

## What is broken or missing for an AI agent

- **Bids are invisible before the bid.** `get_land_auctions` never calls `neighbourAuctionBids` (`land-auctions.ts:101-162`), and `buildObservation` has no auction or bid content (`observe.ts`). The only way to learn the top neighbour bid is to lose an auction and read the rejection `data` (`:297-315`) — a trial-and-error loop the persona cannot afford across two 15-day windows.
- **"Deterministic under `--seed 1`" is trivially true but seed-independent.** The RNG-free `stableUnitInterval(neighbour.id)` (`lease-engine.ts:625-632,665`) means the same neighbour bids appear under every seed; only standing changes via community mechanics and the cycle via market prices. A strategy tuned on seed 1 transfers unchanged to all seeds, which is not the seed-addressed determinism described in [[lat.md/simulation#Determinism]].
- **Published standing is not the bid input the engine uses.** Observation exposes `standing`, `distanceKm`, `bearing`, `sensitiveCrop` (`observe.ts:924-930`), but the engine also applies distance bands, fixed standing/appetite factors and the cycle (`lease-engine.ts:663-666`); an agent doing its own arithmetic from observation cannot reproduce the clearing bid exactly.
- **Neighbours are seeded from a static catalog.** `src/farmbench/engine/scenario.ts:452-465` builds neighbours from `catalog.community.neighbours` with fixed standing, so neighbour pressure is constant across seeds at season start.

## How to fix

1. Expose the exact engine projection: add `projectedNeighbourBids` to `get_land_auctions` (`land-auctions.ts:137-162`) by calling `neighbourAuctionBids` with the same reserve, cycle and neighbour inputs used at `:263-275`.
2. If seed-dependent neighbour competition is intended, derive the appetite factor from a seed-addressed RNG stream (`RNG_STREAMS`, [[lat.md/simulation#Determinism]]) instead of `stableUnitInterval(neighbour.id)`, and publish a fixed-seed bid table in the reference artifact.
3. Return `topNeighbourId`, `topNeighbourBidCentsPerAcre` and `clearingBidCentsPerAcre` in the pre-bid read so the sealed bid can be sized without losing a lot.
4. Add a seeded assertion that the projected bids shown by the read tool equal the bids consumed by `settleLeaseAuction` for the same lot and day.

## Evidence

Source-verified: `src/farmbench/engine/lease-engine.ts:625-632,638-687,718-732,745-759`; `src/farmbench/tools/registry/land-auctions.ts:101-162,263-285,297-315`; `src/farmbench/engine/observe.ts:924-930`; `src/farmbench/engine/scenario.ts:452-465`; `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:80-108`. Runtime probe did not open an auction, so neighbour-bid values were verified from source and tests only.
