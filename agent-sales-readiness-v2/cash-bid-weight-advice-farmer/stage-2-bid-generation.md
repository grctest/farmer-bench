# Stage 2 — Bid generation

The cash bid must be a seeded, noisy quote tied to a real market close rather than a constant or a caller-supplied number.

## What works

- `[src/farmbench/engine/market-rhythm.ts#cashBidCents]` (`market-rhythm.ts:137-152`) reads `state.market.pricesCents[marketCrop(crop)]`, returns `null` if absent, and draws `uniform(seed,'markets.report',state.clock.day,'bid:<crop>',0)` to produce `round(close*(0.98+cadence*0.04))` — a ±2% seeded bid around a live close. `[[lat.md/simulation#Determinism]]`
- The seed is the dispatcher context seed (`tools/registry/market-rhythm.ts:37-38`, default `'farmbench'`), so a fixed-seed run is deterministic. `tests/unit/engine/market-rhythm.test.ts:81` asserts the bid shape.

## What is broken or missing for an AI agent

- The bid is **strictly advisory**: its only production caller is `manage_markets action=bid` (`tools/registry/market-rhythm.ts:55-62`), which returns `{crop,bidCents}` and leaves `state` unchanged. No sale path consumes it (Stages 4–6).
- The returned number has no `isSettlementPrice:false`, `engineQuoteCents`, `asOfClose` or `enablingTool:'sell_spot'` marker, so an agent can easily plan margins against it as if it were executable.

## How to fix

- Mark the result advisory and include the engine quote and enabling tool; add an executable `sell_signal` action (Stage 4) that prices from the engine quote.

## Evidence

- `market-rhythm.ts:137-152`; `tools/registry/market-rhythm.ts:55-62`; `tests/unit/engine/market-rhythm.test.ts:81`; `dispatcher.ts` seed context.
- `[[lat.md/events-markets#Market report rhythm]]`; probe unrun (EIO).
