# Stage 5 — Market wiring

The event-adjusted close must reach the live sale path through the market system.

## What works

- `createMarketSystem` writes `pricesCents` with the overlay and a `spikeMultiplier` field into `state.market` (`market-system.ts:189-205`).
- `[src/farmbench/engine/market-system.ts#counterpartySalePriceCents]` (`market-system.ts:890-904`) reads `state.market.pricesCents` through `marketPrice` (`markets.ts:441-443`), so the bumped close is the base for every sale quote; `sell_spot` uses that helper (`markets-tool-sell-spot.ts:150-160`).
- The system is assembled unconditionally by `createStandardSystems` (`systems.ts:193`) and runs in canonical order with `events` before `markets` (`tick.ts:26-40`). `[[lat.md/simulation#Tick ordering]]`

## What is broken or missing for an AI agent

- No wiring gap for this lens. The residual issue is representational: `marketPrice` has no notion of *why* a price is elevated, so sale results and observations cannot distinguish a spike bump from noise or seasonality (Stages 1, 8).
- `settledLotPriceCents` can still prefer a lot's book value over the bumped quote for premium-graded lots (`market-sale-paths.ts:164-185`), which mutes the wiring effect (Stage 6).

## How to fix

- Persist `spikeMultiplier`/`bumpCentsPerUnit` into the quote provenance surfaced by `sell_spot` and the saleable-lot observation so the bump is attributable.

## Evidence

- `market-system.ts:189-205,890-904`; `markets.ts:441-443`; `systems.ts:136-153,193`; `tick.ts:26-40`; `market-sale-paths.ts:164-185`.
- Probe unrun (EIO); wiring verified by caller chain.
