# Stage 6 — Reputation and standing (`term loan`)

**Stage verdict: Partially functional (source-verified; TL-02).**

| Gate | Evidence |
|---|---|
| Engine | `COUNTERPARTY` has no `lender` key (`reputation.ts:18-42`); `LENDER_REPUTATION_KEY = 'lender'` (`:80`); multipliers (`:106-126`); `recordDefaultReputation` (`:255-266`); `applyCreditRatingEvent`/`recordLoanDefaultConsequences` (`credit.ts:461-500`). |
| Handler | `request_credit` uses `creditRatingFromApplications` and `creditRateBps(product, rating, primePct)` (`finance-credit.ts:178-181,308-312`); no reputation score read. |
| Scheduler/Night | `interestAccrualNight` rate = prime + rating spread + step-up + package spread (`finance/lending-night.ts:78-84`) — no `reputationTermsMultiplier`. |
| State/invariants | Default writes rating marker and lender reputation hit; remembered across later underwriting. |
| Observation | `get_reputation` publishes score/band/multipliers. |
| Ledger/NAV | No money from reputation multipliers in the loan path. |
| Symbols | `reputation.ts#reputationTermsMultiplier/#recordDefaultReputation`; `credit.ts#recordLoanDefaultConsequences`. |

**Evidence matrix:** default remembered — source-verified; terms multiplier reaching loan rate — **source-verified absence** (TL-02; same as OL-02, distinct instrument).

**Finding TL-02 (Medium):** apply the persisted lender reputation score through `reputationTermsMultiplier` in term pricing or document the multiplier as buyer-side only. **Regressions:** positive — a default raises the next term rate; negative — neutral score keeps prime + rating spread.
