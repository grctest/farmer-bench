# Stage 6 — Reputation

**Current state: works.**

`reputationPriceMultiplier` and `reputationTermsMultiplier` are consumed in forward settlement and shortfall terms, and `recordSaleReputation`/`recordDefaultReputation` fire on clean delivery/default (`src/farmbench/engine/reputation.ts`). The spot channel now uses `counterpartySalePriceCents` via `sell_spot` (`src/farmbench/tools/registry/markets.ts:203`, CH-7 FIXED). Source-verified, runtime not re-probed.
