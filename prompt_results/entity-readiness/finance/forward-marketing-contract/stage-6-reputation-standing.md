# Stage 6 - Reputation and standing

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Counterparty registry | `COUNTERPARTY` | `engine/reputation.ts:18` | source-verified |
| Buyer standing | `getBuyerStanding(state, buyer)` from persisted score + compliance | `engine/buyer-standing.ts:100-135` | source-verified |
| Price multiplier | `reputationPriceMultiplier` | `engine/reputation.ts:109`; `marketing-contracts.ts:1098-1102` | source-verified |
| Terms multiplier | `reputationTermsMultiplier` | `engine/reputation.ts:115` | source-verified |
| Service-fee multiplier | `reputationServiceFeeMultiplier` | `engine/reputation.ts:127` | source-verified |
| Buyer default memory | `recordDefaultReputation` after a buyer default | `marketing-contracts.ts:999` | source-verified |
| Seller shortfall memory | standing hit + `recordDefaultReputation` | `marketing-contracts.ts:1334-1368` | source-verified |
| Blacklist | buyer added to `blacklistedBuyers` on default | `marketing-contracts.ts:940-949` | source-verified |

## Trace

Delivery price is `effectiveBasePrice * standing.priceMultiplier`, where standing comes from persisted counterparty data, never a caller argument. A buyer default applies the published haircut, blacklists the buyer, lowers standing and calls `recordDefaultReputation`. A seller shortfall separately lowers standing and records a default; the code comments correctly keep the two directions distinct.

## Stage verdict

**Fully functional.** Standing is persisted and consequential in both directions.
