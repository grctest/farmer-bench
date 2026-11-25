# Stage 3 — Price effect

Reputation now demonstrably changes cash: the price multiplier has live callers in spot, elevator and forward settlement, and a read-only observation quote exposes it before a sale. The remaining defect is consistency — `sell_direct` passes a standing-derived value into the reputation field, and the elevator averages two tracks.

## What works

- `reputationPriceMultiplier` (`src/farmbench/engine/reputation.ts:61-64`) spans ±5% and is called by `counterpartySalePriceCents` (`engine/market-system.ts:890-902`) → `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:151-162`), by `settledLotPriceCents` (`engine/market-sale-paths.ts:109-130`) → elevator/direct, and by forward settlement (`marketing-contracts.ts:936-940`). [[lat.md/events-markets#Markets and prices]]
- Neutral score 50 yields exactly 1.0 (`reputation.ts:61-64`), so default runs are unchanged.
- Observation publishes `buyerStandingMultiplier` and a pre-sale `netQuoteCentsPerUnit` (`observe-views.ts:316-318,353-375`), so an agent can compare buyers before invoking a tool. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- `recordSaleReputation` closes the loop after each successful sale (`reputation.ts:154-161`; `markets-tool-sell-spot.ts:497-501`).

## What is broken or missing for an AI agent

- `sell_direct` supplies `counterpartyScore: standing` from `marketSalePaths.counterpartyStanding` (`market-channels.ts:573-580`) into a field documented as a buyer reputation score (`market-sale-paths.ts:109-130`), so a high-reputation/low-standing buyer is priced inconsistently across channels. (F-07)
- Elevator settlement averages reputation and standing (`logistics.ts:892-901`), a third rule; no single state-derived score is used everywhere. (F-04)
- No NAV counterfactual proves the premium survives to terminal value; `computeNav` folds cash generically (`scoring.ts:371-546`) with no reputation bucket. (F-08)

## How to fix

1. Pass one state-derived score (from the canonical accessor) at every `settledLotPriceCents` and `counterpartySalePriceCents` call.
2. Add a trusted-vs-blacklisted NAV counterfactual that asserts the premium lands in cash and terminal NAV.
3. Rename the `counterpartyScore` field where a standing value is supplied, or convert the standing track onto the score.

## Evidence

`reputation.ts:61-64`; `market-system.ts:890-902`; `market-sale-paths.ts:109-130`; `markets-tool-sell-spot.ts:151-162,497-501`; `logistics.ts:892-901`; `market-channels.ts:573-580`; `marketing-contracts.ts:936-940`; `observe-views.ts:316-318,353-375`. Probe unavailable (EIO).
