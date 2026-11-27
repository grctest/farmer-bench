# Stage 4 — Variant pricing

The agent expects `priceHtaContract` and `contractPricingType` to drive genuinely different locked, spot, spread and floor outcomes. **Ready:** the suspected advisory/dead seam is disproven — `price_hta` mutates contract state and settlement reads it.

## What works

- `priceHtaContract` (`src/farmbench/engine/marketing-contracts.ts:659-710`) is called by the `price_hta` tool (`src/farmbench/tools/registry/markets.ts:409-425`) and writes `priceCentsPerUnit` plus `htaPriced:true` into `market.contracts` (`:692-708`).
- `settleDueForwardContracts` (`marketing-contracts.ts:713-1248`) resolves `effectiveType = contractPricingType(contract)` (`:924`) and base price (`:925-932`): unpriced HTA floats at delivery-day spot, priced HTA keeps its locked price, basis adds the agreed spread, min-price takes `max(floor, spot)`; `qualityAdjustedPriceCents` then applies grade (`:1036-1039`).
- `contractPricingType` (`src/farmbench/engine/markets.ts:115-119`) returns `pricingVariant ?? type`, so variants survive the state invariant that stores them as `type:'forward'`. [[lat.md/events-markets#Contracts and futures]]

## What is broken or missing for an AI agent

- `priceHtaContract` requires the contract to be `contractPricingType(...)==='hta'` and `status==='open'` (`marketing-contracts.ts:672-681`); once settlement runs the window closes, and no read tool returns the `htaPriced` flag or the locked price except raw market state (F-03).
- The HTA price is the *current* `marketPrice` at the moment of `price_hta` (`:682-685`), so an agent pricing early removes upside — a legitimate strategy choice but one not explained in observation.

## How to fix

1. Add a settlement-receipt/read tool returning `pricingVariant`, `htaPriced`, locked price and effective settlement price (stage 6).
2. Add a regression test that an HTA priced at spot `P` settles at `P` (grade-adjusted) even if delivery-day spot moves.

## Evidence

Source-verified: `marketing-contracts.ts:659-710,713-1248,924-932,1036-1039`; `markets.ts:409-425,115-119`. Fixed-seed probe unavailable (F-07). [[lat.md/marketing-channels#Forward contracts and collections]]
