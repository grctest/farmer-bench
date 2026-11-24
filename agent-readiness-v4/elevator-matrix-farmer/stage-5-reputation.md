# Stage 5 — Reputation

Counterparty standing and reputation must move price and terms on the grain path.

## Intended behavior

`lat.md/community-welfare#Counterparty reputation` describes price/terms multipliers that move with sale behaviour and defaults.

## What works now (source-verified)

- `src/farmbench/tools/registry/logistics.ts:755-764` now averages `getReputationScore(state, dest)` with `counterpartyStanding[dest]` into `buyerScore`, which feeds the price path — a post-v3 improvement over "settle_elevator ignores reputation entirely".
- Buyer defaults/appeal remain recorded in `src/farmbench/engine/marketing-contracts.ts` / `market-system.ts`.

## What is broken or missing now

- **F-06 (residual):** `reputationTermsMultiplier` (`src/farmbench/engine/reputation.ts`) is still not wired into the grain price/settlement path (source-verified); the settled-lot floor can still mask a discount on value-bearing lots. Reputation is partly live, not fully.

## Exact fixes

1. Apply `reputationTermsMultiplier` after the settled-price floor and route `settle_elevator` through the same score used by `sell_spot`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
