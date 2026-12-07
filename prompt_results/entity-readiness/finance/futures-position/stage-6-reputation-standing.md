# Stage 6 - Reputation and standing

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Counterparty band | `COUNTERPARTY.processor` read by the maintenance floor | `engine/reputation.ts:18`; `engine/market-system.ts:1116` | source-verified |
| Standing uplift | floor widens as standing falls (`(1 + (50 - score)/500)`) | `market-system.ts:1114-1118` | source-verified |
| Price multiplier | `reputationPriceMultiplier` | `engine/reputation.ts:109` | source-verified |
| Terms multiplier | `reputationTermsMultiplier` | `engine/reputation.ts:115` | source-verified |
| Service-fee multiplier | `reputationServiceFeeMultiplier` | `engine/reputation.ts:127` | source-verified |
| Default memory | `recordDefaultReputation` | `engine/reputation.ts:266` | source-verified |
| Liquidation path calls default memory | **No** | `market-system.ts:1278-1312` | source-verified |

## Trace

The maintenance floor is derived from persisted broker standing, so a low-standing agent cannot use reputation to defer a margin call. That is a correct use of standing. However, the forced-liquidation path posts the loss and removes the position without calling `recordDefaultReputation` or otherwise lowering standing. A repeated margin default therefore leaves no standing trace.

## Stage verdict

**Partially functional.** Standing changes terms (good), but a default is not remembered on liquidation (see finding FUT-02).
