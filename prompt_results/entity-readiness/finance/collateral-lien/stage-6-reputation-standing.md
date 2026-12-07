# Stage 6 - Reputation and standing

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Counterparty registry | `COUNTERPARTY` | `engine/reputation.ts:18` | source-verified |
| Price multiplier | `reputationPriceMultiplier` | `engine/reputation.ts:109` | source-verified |
| Terms multiplier | `reputationTermsMultiplier` | `engine/reputation.ts:115` | source-verified |
| Service-fee multiplier | `reputationServiceFeeMultiplier` | `engine/reputation.ts:127` | source-verified |
| Default memory | `recordDefaultReputation` | `engine/reputation.ts:266` | source-verified |
| Lender terms use standing | `reputationTermsMultiplier(lenderScore)` in lending Night | `engine/finance/lending-night.ts:86` | source-verified |
| Credit rating | persisted in applications, read by `get_lender_status` | `tools/registry/finance.ts:1271-1273` | source-verified |

## Trace

Lender and buyer terms derive from persisted standing and compliance, not from caller labels. A default is recorded through the shared reputation helper. The `whatIf` readout can accept a caller `rating`, but it is clearly a hypothetical branch (`basis: 'hypothetical'`, `finance.ts:1424-1425`); the recorded section still reports the persisted rating.

## Stage verdict

**Fully functional** for the recorded path. The `whatIf` echo is a presentation concern (stage 8).
