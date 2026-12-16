# Stage 4 - Neighbour bids

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/lease-engine.ts#neighbourAuctionBids` (842), `#stableUnitInterval` (830), `src/farmbench/tools/registry/land-auctions.ts` read (207-221) and bid (423-435).

## What works

- Bids are pure and deterministic: `reserve × standingFactor × distanceFactor × appetite × cycleFactor × incrementFactor`, where appetite comes from an FNV-1a hash of the neighbour id (no wall-clock RNG). The list is sorted by bid descending, then id.
- Only `kind === 'farm'` (or unkinded) neighbours bid, so a town or food bank cannot outbid the agent.
- The same function feeds both the pre-bid preview (`:210`) and the clearing (`:922-929`), so what the agent is shown is what it is cleared against.

## What is broken

- The bids are seed-independent: they do not consume the run seed or RNG stream, so two runs with different seeds but the same neighbours and market state produce identical bids. That is deterministic as documented, but it means the auction outcome is not part of seed-driven variation.
- For sale lots the function is called with a *total* reserve but returns fields named `bidCentsPerAcre` (`land-auctions.ts:211`, `:430`).

## Fix

Rename the fields to unit-neutral `bidCents` (and convert explicitly at display), and optionally mix the run seed into the appetite hash.
