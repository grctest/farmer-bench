# Stage 4 - Standing interaction

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works with a double application** (F63-1).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Premium scaled by standing | `directPremiumPct(headline, standing)` | `src/farmbench/engine/direct-channels.ts:92` | source-verified |
| Price helper | `directSalePriceCents(base, premiumPct, standing)` | `src/farmbench/engine/direct-channels.ts:101` | source-verified |
| Standing read from state | `getBuyerStanding(state, channelId)` | `src/farmbench/tools/registry/market-channels.ts:894` | source-verified |
| First application | channel price uses standing | `src/farmbench/tools/registry/market-channels.ts:1095` | source-verified |
| Second application | `counterpartyScore: standing` into settlement | `src/farmbench/tools/registry/market-channels.ts:1113` | source-verified |
| Reputation multiplier | `reputationPriceMultiplier(score)` | `src/farmbench/engine/reputation.ts:109` | source-verified |
| Standing clamped | `clampStanding` 0..100 | `src/farmbench/engine/direct-channels.ts:208` | source-verified |
| Observable before/after | response includes `standing`, `nextStanding` | `src/farmbench/tools/registry/market-channels.ts:1233` | source-verified |

## Trace

The direct-channel price is `base * (1 + headlinePremium * standing/100 / 100)`. Then `settledLotPriceCents` receives `counterpartyScore = standing` and multiplies the result by `reputationPriceMultiplier(standing)` (0.95..1.05). Both are state-derived, so no caller can set them, but the effective standing elasticity is the product of the two curves.

## What works

Standing moves the price and the before/after values are visible in the response.

## What is broken

Double application overstates the standing effect (F63-1).

## Fix

Pass `counterpartyScore` only when the channel price did not already embed standing. Regression: a sale at standing 90 matches the published single-multiplier formula to the cent.
