# Stage 6 — Reputation and standing (operating line)

Verdict: **partial** — standing is persisted and does change sale/consult prices, but it never changes lender credit terms. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `COUNTERPARTY` registry exists | source-verified | `engine/reputation.ts:18` | pass |
| `reputationPriceMultiplier` / `Terms` / `ServiceFee` exist and are bounded | source-verified | `reputation.ts:75,81,93` | pass |
| `recordDefaultReputation` exists | source-verified | `reputation.ts:209` | pass |
| Multipliers feed sale/elevator/consult prices | source-verified | `market-sale-paths.ts:162`, `elevator.ts:1158`, `consultation.ts:393` | pass |
| Multipliers feed credit rate or rating | source-verified | `credit.ts#creditRatingFromApplications:403` uses only `programsState.applications` | **fail (F-13)** |
| `recordDefaultReputation` called on loan default | source-verified | only `marketing-contracts.ts:941,1281` (buyer default) | **fail (F-02)** |

## Full trace

- **Public tool/action + schema:** `get_credit_status`, `get_lender_status`, `get_programs` read standing; sale tools consume `counterpartyScore`.
- **Registration/availability:** read tools phase `*`; no gate.
- **Handler:** `reputation.ts#counterpartyReputationMultipliers:148`, `#adjustReputation:164`, `#recordSaleReputation:199`, `#recordDefaultReputation:209`.
- **Engine mutation:** reputation records live in community state; credit rating markers live separately in `programsState.applications` (`CREDIT_RATING_PREFIX`).
- **Scheduler/Night:** `applyOverdraftDistress` downgrades rating after 3 negative-cash days (`credit.ts:477-542`); no reputation call.
- **Persisted state/invariants:** `reputation.ts#getCounterpartyReputation`; `credit.ts#creditRatingFromApplications`.
- **Observation/alert:** `observe-views.ts:961` publishes price/terms multipliers; `get_credit_status` publishes recorded rating only.
- **Ledger/NAV:** no direct reputation posting; sale price changes flow to cash through `market-sale-paths.ts`.
- **Fix refs:** F-02, F-13.
