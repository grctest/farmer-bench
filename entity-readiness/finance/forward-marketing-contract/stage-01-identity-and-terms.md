# Stage 1 — Identity and terms (forward contract)

Verdict: **pass** — status values and terms are state-derived and exposed by `get_contract_terms`/`get_contract_settlement`. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| Statuses `open|pending_payment|settled|defaulted` | source-verified | `engine/markets.ts:126-130` | pass |
| `ForwardMarketingContract` fields incl. pricingVariant | source-verified | `markets.ts:133-164` | pass |
| `get_contract_terms` single entry, phase `*` | source-verified | `tools/registry/quotes.ts:595` | pass |
| Terms from state, spot from engine | source-verified | `quotes.ts:599-625` | pass |
| `get_contract_settlement` single entry | source-verified | `quotes.ts:641` | pass |

## Full trace

- **Public tool/action + schema:** `get_contract_terms` / `get_contract_terms`, `get_contract_settlement` / `get_contract_settlement`; generated schemas carry `contractId`, `contract_id`, `filed`, `inspectorSignoff`, `weatherRecord`.
- **Registration/availability:** both registered once in `quotes.ts`; phase `*`, readOnly.
- **Handler:** `quotes.ts#getContractTermsTool:599-626` returns contracts with spot, offer, fee bands, enabling tool; `#getContractSettlementTool:645-670` returns settlement lines.
- **Engine mutation:** none (read path).
- **Scheduler/Night:** `settleDueForwardContracts` in `marketing-contracts.ts` writes the statuses.
- **Persisted state/invariants:** `state.market.contracts`; invariant hub enforces forward/deferred status rules (`invariants.md:11`).
- **Observation/alert:** `namedDeadlines` publishes delivery/payment dates (`observe-alerts.ts:399-421`).
- **Ledger/NAV:** settlement lines feed cash/receivables once.
- **Fix refs:** F-14 (bad enabling tool in settlement read).
