# Stage 6: Reputation and collections

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: completed sales/defaults feed reputation, which changes later prices/terms; scheduled collections and appeals are visible.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `get_reputation` | `community.ts:406` | source-verified | pass |
| Effective | sale reputation | `recordSaleReputation` (`reputation.ts:256`) used `buyer-standing.ts:163` | source-verified | pass |
| Effective | default reputation | `recordDefaultReputation` (`reputation.ts:266`) used `marketing-contracts.ts:999` | source-verified | pass |
| Effective | price multiplier | `reputationPriceMultiplier` (`reputation.ts:109`) used `buyer-standing.ts:83`, `131` | source-verified | pass |
| Effective | terms multiplier | `reputationTermsMultiplier` (`reputation.ts:115`) used `credit.ts`, `lending-night.ts:86` | source-verified | pass |
| Executed | regulator standing view | `regulatorStandingView` (`reputation.ts`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `get_reputation` reads counterparty and regulator standing.
- **Registration/availability:** community domain, read-only.
- **Handler:** `buyer-standing.ts` maps score to price/terms multipliers (`83`, `131-134`).
- **Engine mutation:** reputation is adjusted on sale/default (`reputation.ts:256-266`).
- **Scheduler/Night caller:** lender terms read reputation in `lending-night.ts:86`.
- **Persisted state/invariants:** counterparty scores under `reputation.counterparties`.
- **Observation/alert:** the same multipliers are surfaced in status readouts (`logistics.ts:2027`).
- **Ledger/NAV:** reputation changes actual sale price and credit terms, not just a readout (`market-sale-paths.ts:621`, `credit.ts:779`).
- **Source symbol:** `reputationPriceMultiplier` (`reputation.ts:109`).
- **Evidence class:** source-verified.

## Result

Reputation affects live settlement and credit pricing. No defect found in the traced scope. Not re-probed at runtime.
