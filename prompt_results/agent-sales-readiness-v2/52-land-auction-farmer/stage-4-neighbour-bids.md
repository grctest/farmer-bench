# Stage 4 - Neighbour bids

Question: `neighbourAuctionBids` - are bids deterministic under `--seed 1` and consumed by clearing?

## What works

- `neighbourAuctionBids` (`src/farmbench/engine/lease-engine.ts:842-900`) is deterministic and seed-free: it hashes the neighbour id with FNV-1a (`stableUnitInterval`) for an appetite term, then multiplies reserve x standing factor (0.88..1.08) x distance factor (1.04/1/0.97) x appetite (0.9..1.08) x cycle factor x optional increment. Results are sorted by bid desc, id asc. Same inputs -> same bids, independent of wall clock or RNG.
- Only `farm` neighbours (or untyped) bid (`filter(kind === undefined || kind === 'farm')`).
- Clearing consumes them: `settleLeaseAuction` compares the agent bid against the top neighbour bid (`lease-engine.ts:909-1000`), and the bid handler passes the live neighbour roster (`land-auctions.ts:432-445`).
- `get_land_auctions` previews the same function with the same inputs (`land-auctions.ts:210-240`), so the preview and the clearing agree.

## What is broken or missing

- Determinism is strength and weakness: because the preview shows the exact top neighbour bid and a loss returns the full bid list, the agent can compute the winning bid exactly (FB-52-02).
- Bids are reserve-scaled, so a low catalog reserve for a sale lot also suppresses neighbour competition (ties into FB-52-01).

## Fix

See FB-52-02.
