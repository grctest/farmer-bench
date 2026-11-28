# Stage 6 — Reputation link

**Question:** does standing feed a live price/trust effect analogous to `reputationPriceMultiplier`?

## What works

- `src/farmbench/engine/reputation.ts#reputationPriceMultiplier:106` is a live settlement signal consumed by `src/farmbench/engine/market-sale-paths.ts:237` and `src/farmbench/engine/buyer-standing.ts:64,112`. `lat.md/community-welfare.md#Counterparty reputation` documents it as priced trust. **[source-verified]**

## What is broken / missing

- **F2 (MEDIUM, residual):** `reputationPriceMultiplier` takes a reputation `score`, not the `StandingBand` from `standingRating`, and no path passes the advisor band into it. The advisor band therefore has no price/trust effect analogous to counterparty reputation. **[source-verified]**

## How to fix

- If standing is a trust signal, map `StandingBand` to a bounded score and feed `reputationPriceMultiplier`; otherwise document the two as independent authorities (advisor band = disclosure, reputation = settlement pricing).
