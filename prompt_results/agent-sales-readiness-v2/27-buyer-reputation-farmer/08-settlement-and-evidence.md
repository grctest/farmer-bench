# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** Standing changes realized cash within a season: every spot sale applies
  `destStanding.priceMultiplier` (`markets-tool-sell-spot.ts:461`) and an elevator ticket applies the
  terms multiplier (`elevator.ts:1316`), so a ±5%/±10% swing is real money.
- **source-verified** Buyer standing moves durably: sales add +1/+2 (`recordSaleReputation`),
  defaults subtract 25/30, delivery misses cut standing and add a penalty, and blacklist state
  blocks outlets.
- **source-verified** The scoring rule reads NAV, and reputation is explicitly not valued into NAV
  (`src/farmbench/engine/reputation.ts:1-4`); its effect is indirect through prices and access.
- **committed-artifact** `lat.md/community-welfare.md#Counterparty reputation` and
  `lat.md/finance.md#Final finance parity pass` document the standing-to-terms chain.

## What is missing for an evidence claim

- **source-runtime** No runtime probe was run in this session, so the exact seeded cash delta is
  established by source tracing rather than an executed comparison.
- **source-verified** There is no paired counterfactual lens for buyer reputation in the lifecycle
  drivers, so no committed artifact isolates its contribution.

Verdict: not cosmetic for price/terms/access, but not ranked directly.
