# Stage 4 - Deterministic neighbour bids

Question: are `neighbourAuctionBids` deterministic under `--seed 1` and consumed by clearing?

Status: **works** - deterministic, and consumed by the `OUTBID` decision. One design note: they are seed-independent.

## What the docs say

`lat.md/events-markets.md` (Supply shocks and competitors) and `lat.md/simulation.md` (Determinism): every stochastic path is seeded and stream-addressed. `lat.md/design-decisions.md` (Determinism first) requires replay identity.

## What the code does

`neighbourAuctionBids` (`src/farmbench/engine/lease-engine.ts:842-891`):

- Filters to neighbours whose `kind` is absent or `'farm'`, so town/food-bank/landlord rows never bid.
- `standingFactor = 0.88 + standing/100 * 0.2`; `distanceFactor` 1.04 within 5 km, 1 within 15 km, else 0.97; `appetite = 0.9 + stableUnitInterval(id) * 0.18`; `cycleFactor = 0.95 + cycle * 0.1`; `incrementFactor = 1 + min(100, incrementPct)/100`.
- `stableUnitInterval` is an FNV-1a hash of the neighbour id only (`lease-engine.ts:830-836`). No RNG stream, no run seed, no clock.
- Results are sorted by bid descending with `compareCodeUnits` as the tie-break, so ordering is canonical.

Consumption:

- `settleLeaseAuction` (`lease-engine.ts:909-974`) recomputes the same bids and returns `OUTBID` when `agentBid < topNeighbourBid`, otherwise `WON` (ties go to the agent).
- `get_land_auctions` previews the top bid and the count (`land-auctions.ts:253-265`).

### Probe (seed 1)

Probe 3 fed the live neighbours and the CRP sale reserve to `settleLeaseAuction`:

```json
{ "helperTopNeighbourPerAcre": 6963037, "helperClearingPerAcre": 6963037,
  "helperWon": false, "helperReason": "OUTBID",
  "bids": [ { "neighbourId": "neighbour-hansen", "bidCentsPerAcre": 6963037 },
            { "neighbourId": "neighbour-orchard", "bidCentsPerAcre": 6516606 } ] }
```

The same top bid appears in `get_land_auctions` as `topNeighbourBidCentsPerAcre: 198944` (per-acre preview, `6,963,037 / 35 = 198,943.9`). Two calls with identical inputs return identical bids.

## What works

- Fully deterministic (hash-addressed, no wall-clock RNG) and stable across a replay.
- Consumed by clearing: a bid at the reserve on the CRP lot is rejected `OUTBID`, not silently won.
- Only farm-kind neighbours compete; the sort is canonical.

## What is broken or missing for an AI agent

- **Seed-independent by construction.** Unlike every other stochastic domain, the auction does not vary with the run seed: two seeds with the same neighbours and market produce identical bids. That satisfies "deterministic under --seed 1" but removes the auction from seed-driven generalization. (Low)
- **Preview is partial.** Only the top bid and count are visible before bidding; the full ladder is returned only after a bid.
- **Unit drift at the boundary.** The helper's `bidCentsPerAcre` is a per-acre value for rent lots but a total for sale lots (see stage 5).

## Fix

- If seed variation is intended, mix `systemSeed(context)` into the appetite hash (`stableUnitInterval`) on a dedicated stream; otherwise document the deliberate seed-independence in `lat.md`.
- Publish the full ladder in the preview (it is cheap and already deterministic).
- Make the bid unit explicit in `LeaseAuctionResult` (`unit: 'cents_per_acre' | 'total_cents'`).
