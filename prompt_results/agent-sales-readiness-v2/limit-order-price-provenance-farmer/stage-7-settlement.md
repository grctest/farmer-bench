# Stage 7 — Settlement

WORKS: fills post cash and buyer standing, not just a notice..

## What works

- `sellSpotLot` posts the sale to `cash`, decrements inventory, and the fill path calls `recordBuyerSale(next, "elevator", sold.revenueCents)` (`market-system.ts:1346-1376`); grade/friction handling runs through the same helper.
- Rejected/expired paths are notices only, which is correct because no fill occurred.

## What is broken or missing for an AI agent

- Because the fill uses raw `marketPrice` instead of `spotQuoteForLot`, a fill can bypass the grade floor that a direct `sell_spot` applies — the two paths can pay different amounts for the same lot.

## How to fix

- Route the fill through the authoritative `spotQuoteForLot`/`sellSpotLot` chain.

## Evidence

- Source-verified: `market-system.ts:1346-1376`; `markets.ts:721-791`.

Lens: Limit/stop fills and catalog provenance for base prices may both be dead.

Persona: Seed-1 agent placing limit orders, expecting fills against the engine price path, and checking that base prices trace to a catalog source.
