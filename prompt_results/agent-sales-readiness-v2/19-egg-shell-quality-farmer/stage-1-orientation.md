# Stage 1 — Orientation

Question: does `buildObservation` expose shell quality, housing tier and egg sale terms before
marketing?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Shell alerts | `poultry.ts:799-803` | Shell quality below 80 emits an alert "eggs grade below top price"; `poultryAlerts` feeds `buildObservation` (per `lat.md/livestock.md:105`). | source-verified |
| Housing guide read | `housing.ts#getHousingGuide` (286-294) exposed by the housing tool `get_herd_guide` (`housing.ts:978`) | Matrix rows include `eggPremiumMultiplier` and grade labels. | source-verified |
| Sale terms | `registry-livestock-sales.ts:1416-1435` | Sale response reports `productQualityMultiplier`, `eggShellQualityMultiplier`, `eggHousingPremium`. | source-verified |
| Pre-sale quote | `market-channels.ts` livestock-product channel | Quote path reuses `sellLivestockProduct`. | source-verified |

## Trace

The agent can see the housing guide before committing, receives a shell-quality alert when the
flock falls below the top-price band, and the sale response discloses every multiplier that
priced the lot. The sale terms are therefore observable both before and after the decision.

## Verdict: Functional
