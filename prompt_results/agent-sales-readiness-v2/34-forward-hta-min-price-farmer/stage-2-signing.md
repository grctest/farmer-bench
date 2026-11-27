# Stage 2 — Signing

The agent signs one of each contract variant and expects dispatcher-reachable state mutation with caller prices rejected. **Ready:** all five types validate and persist, HTA/basis/min-price keep a state-valid `pricingVariant`, and caller `price`/`priceCents` are rejected at the tool boundary.

## What works

- `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:275-407`) validates the channel, delivery slot and type, rejects `price`/`priceCents` (`:345-363`), and forwards floor/basis as `Math.trunc` (`:364-405`).
- `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:357-653`) validates terms, capacity and moisture spec (`:365-430`), checks the blacklist (`:432-444`), clamps caller floor/basis (`:499-533`) and persists `pricingVariant` for HTA/basis/min-price while keeping `type:'forward'` in state (`:594-601`). `contractPricingType` (`src/farmbench/engine/markets.ts:115-119`) reads the variant. [[lat.md/events-markets#Contracts and futures]]

## What is broken or missing for an AI agent

- No driver or committed artifact signs each variant; stage 8 (F-04).
- The tool requires `deliverySlot` to be `morning` or `afternoon` (`markets.ts:318-343`) while the engine's default is `evening` (`marketing-contracts.ts:449`); an agent omitting the slot gets a channel-derived value, which is fine, but the divergence is undocumented.

## How to fix

1. Add a contract-variants driver that signs one of each type and records the persisted `pricingVariant`, fee and notional (F-04).
2. Document the delivery-slot default in the tool description.

## Evidence

Source-verified: `markets.ts:275-407,318-363`; `marketing-contracts.ts:357-653,449,594-601`; `markets.ts:115-119`. Fixed-seed probe unavailable (F-07). [[lat.md/marketing-channels#Forward contracts and collections]]
