# Stage 1 - Score authority

Every multiplier comes from one persisted per-counterparty score through pure
functions; no tool accepts a caller score, band or multiplier.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_reputation`, `get_market_standing` | `communityToolEntries` | Read handlers | - | - | Reads `state.reputation.counterparties` | Publishes score, band, price/terms multipliers | None (documented: reputation is not valued into NAV) | `src/farmbench/tools/registry/community.ts:417`; `src/farmbench/engine/reputation.ts#reputationReport` | source-verified |
| Derived | - | - | `counterpartyReputationMultipliers` | `price = 0.95 + score/1000` (0.95..1.05), `terms = 0.9 + score/500` (0.9..1.1), `serviceFee = 2 - price` | - | Score clamped 0..100 | - | - | `src/farmbench/engine/reputation.ts#counterpartyReputationMultipliers`, `#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#reputationServiceFeeMultiplier` | source-verified |
| Writer authority | Engine/tool handlers only | - | `adjustReputation` | `score = clamp(score + round(delta))`; defaults counter; regulator violations; one published violation hit per kind/day | Night and handlers | `CounterpartyReputationState` per key; unknown key reads neutral 50 | - | - | `src/farmbench/engine/reputation.ts#adjustReputation:208-261` | source-verified |
| Attestation rejected | Sale tools accept no score/band/multiplier argument | - | - | Multipliers are computed inside handlers from `getBuyerStanding`/`counterpartyReputationMultipliers` | - | Caller price fields are rejected or echoed, not used for standing | - | - | `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` | source-verified |
| Regulator blend | - | - | `regulatorComplianceFactor` | `1 + (regulatorPrice - 1) x 0.25`, neutral exactly 1 | - | Reads persisted regulator score | - | - | `src/farmbench/engine/buyer-standing.ts#regulatorComplianceFactor` | source-verified |
| Seeded keys | - | - | `createReputationState` | Pre-seeds `Object.values(COUNTERPARTY)` | - | Landlord key resolves to the named lessor | - | - | `src/farmbench/engine/reputation.ts#createReputationState`, `#landlordReputationKey` | source-verified |

## Walk decision

- `counterpartyReputationMultipliers` derives every multiplier from persisted
  events, not a caller label: **present**.
- Fully functional: **yes**.
