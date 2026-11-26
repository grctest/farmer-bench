# Stage 6 — Reputation and standing (forward contract)

Verdict: **pass** — this is the one finance instrument where `recordDefaultReputation` is actually called on a default, and standing multipliers are live in sale pricing. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `COUNTERPARTY` + `reputationPriceMultiplier`/`Terms`/`ServiceFee` | source-verified | `reputation.ts:18,75,81,93` | pass |
| `recordDefaultReputation` live caller | source-verified | `marketing-contracts.ts:941,1281` (buyer default) | pass |
| Buyer default haircut remembered against buyer | source-verified | `marketing-contracts.ts#buyerDefaultKey`, `#clearBuyerDefaultMarkers` | pass |
| Sale price uses persisted counterparty score | source-verified | `market-sale-paths.ts:162` | pass |

## Full trace

- **Public tool/action + schema:** `get_contract_terms`, sale tools, `appeal_contract_default`.
- **Registration/availability:** one registration each; `appeal_contract_default` has `REQUIRED_TOOL_ARGS` alternatives (`registry.ts:326-329`).
- **Handler:** `reputation.ts#recordDefaultReputation`, `#getCounterpartyReputation`, `#counterpartyReputationMultipliers`.
- **Engine mutation:** reputation record written at settlement alongside the haircut.
- **Scheduler/Night:** `settleDueForwardContracts` triggers the default/reputation write.
- **Persisted state/invariants:** reputation state validated by `invariants-community.ts`.
- **Observation/alert:** standing/price multipliers published by `observe-views.ts:961`.
- **Ledger/NAV:** default haircut and reputation-adjusted sale price both reach cash.
- **Fix refs:** F-13 noted only for lender-side terms; not applicable to this buyer-facing default.
