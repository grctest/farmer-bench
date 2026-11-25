# Stage 4 — Signal interpretation

The agent must be able to combine a bid and an advice into a concrete sell decision for a specific lot or herd.

## What works

- The two reads can be called in the same phase (`manage_markets` is `M/A/E`), so an agent can in principle compare `bidCents` with `weightClassAdvice` and its own inventory.
- A concrete sale tool exists and settles real state: `sell_spot` (`markets-tool-sell-spot.ts:103-673`) and `send_to_processing` (`tools/registry/markets.ts:894+`).

## What is broken or missing for an AI agent

- There is **no bridging action**: `marketRhythmToolEntries` exposes only `enable`, `calendar`, `bid`, `weight` (`tools/registry/market-rhythm.ts:39-99`); no `sell_signal`/`sell` action accepts `lotId`/`herdId` plus a signal id and invokes the sale engine. A full `src/farmbench` search finds no consumer of either helper on a sale path.
- The agent cannot pass a signal into `sell_spot` — its handler derives price from `counterpartySalePriceCents` and rejects caller prices (`markets-tool-sell-spot.ts:132-167`) — so the only "interpretation" that could affect settlement is a numeric threshold in a generic limit order (Stage 6).

## How to fix

- Add `action:'sell_signal'` to `marketRhythmToolEntries` accepting `lotId`/`herdId`/`quantity`/`signalId`, call the engine helpers server-side, then invoke `sellSpotLot` or the processing-receivable path at the engine quote. Add a seeded test that a favourable `sell` signal increases cash/NAV and records standing.

## Evidence

- `tools/registry/market-rhythm.ts:39-99`; `market-rhythm.ts:137-167`; `markets-tool-sell-spot.ts:132-167,476-496`; `tools/registry/markets.ts:894+,1026-1048`.
- `[[lat.md/validity#Validity#Publication gates]]`; probe unrun (EIO).
