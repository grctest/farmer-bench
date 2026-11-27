# Stage 1 — Orientation

WORKS: commodity move and adjusted input quotes are surfaced together by get_input_market..

## What works

- `get_input_market` computes `commodityMove` from `marketRef.pricesCents["corn"]` and `priceProfiles["corn"].basePriceCents` and passes it into every product quote (`src/farmbench/tools/registry/markets.ts:1466-1496`); each quote reports `commodityMovePct` and `unitPriceCents` (`market-input-quote.ts:111-143`).
- `buildObservation` exposes market prices and buyer terms (`src/farmbench/engine/observe.ts:2280`, `src/farmbench/engine/observe-views.ts:713`).

## What is broken or missing for an AI agent

- No quote reports an energy move or the betas actually applied, so an agent cannot tell that diesel/chemical quotes are only half-coupled.
- FSA calibrated reference (442c corn) is not shown alongside the catalog profile base (500c fallback / 460c catalog), so the baseline is ambiguous.

## How to fix

- Return `energyMovePct`, `appliedBetas` and `referenceBaseCents` per quote; name the FSA reference explicitly if used.

## Evidence

- Source-verified: `markets.ts:1466-1496`; `market-input-quote.ts:111-143`; `calibrated-finance.ts:281-286`.

Lens: Beta pass-through from commodity prices into input quotes, with a hard-coded zero energy leg.

Persona: Seed-1 agent tracking corn moves, reading beta-adjusted input quotes and deciding when selling still nets a profit after coupled input costs.
