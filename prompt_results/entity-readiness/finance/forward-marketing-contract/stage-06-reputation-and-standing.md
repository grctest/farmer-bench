# Stage 06 — Reputation and standing

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `COUNTERPARTY` closed registry | `engine/reputation.ts#COUNTERPARTY:18-42` | Named buyer/elevator/processor/co-op keys, no `buyer` fallback ambiguity | S |
| Multipliers | `reputation.ts#reputationPriceMultiplier:106`, `#reputationTermsMultiplier:112`, `#reputationServiceFeeMultiplier:124` | Persisted 0..100 score; neutral 50 = 1.0; no caller score argument in sale handlers | S |
| Default remembered | `reputation.ts#recordDefaultReputation:255-267`, live callers `marketing-contracts.ts:941,1281` | -25/-30 hit plus `defaults++`, reason `forward contract defaulted`; appeal can restore | S |

## Complete trace

- **Tool / handler**: `appeal_contract_default` (`market-channels.ts:141-197`) resolves the recorded default through evidence, not a caller amount override (CA `marketing-channels.md#Forward contracts`).
- **Engine mutation**: `adjustReputation` writes bounded score and `defaults` count on the named counterparty; `recordSaleReputation` (`reputation.ts:245`) rewards settled sales.
- **Scheduler / Night caller**: default written by `settleDueCollections` when a buyer haircut is realized (CA).
- **Persisted state / invariants**: `state.reputation`; `invariants-community.ts` bounds scores (CA `invariants.md#Livestock and community`).
- **Observation / alert**: `get_reputation`, `get_contract_terms` claim block (FWD-02 caveat), `CONTRACT_DEFAULT` notice.
- **Ledger / NAV**: reputation is advisory-only for NAV (`reputation.ts:6-7`); it changes price/terms/access, never a NAV bucket.
- **Evidence class**: S/CA; no runtime probe.
