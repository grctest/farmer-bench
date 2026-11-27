# Stage 6 — Reputation and standing (`operating line`)

**Stage verdict: Partially functional (source-verified; OL-02).**

| Gate | Evidence |
|---|---|
| Engine | `COUNTERPARTY` closed set lacks a `lender` key (`reputation.ts:18-42`); `LENDER_REPUTATION_KEY = 'lender'` (`:80`); `reputationPriceMultiplier`/`reputationTermsMultiplier`/`reputationServiceFeeMultiplier` (`:106-126`); `recordDefaultReputation` (`:255-266`); `applyRatingEvent`/`applyCreditRatingEvent` (`credit.ts:428-482`); `recordLoanDefaultConsequences` (`:490-500`). |
| Handler | `request_credit` uses `creditRatingFromApplications` and `creditRateBps(product, rating, DEFAULT_PRIME_PCT)` (`finance-credit.ts:178-179,308-312`); `get_credit_status` derives rating from markers (`finance.ts:937`). |
| Scheduler/Night | `interestAccrualNight` uses rating, step-up and package spread — **not** the reputation score (`finance/lending-night.ts:69-84`). |
| State/invariants | Default writes a rating downgrade marker and a lender reputation hit; both persisted. |
| Observation | `get_reputation` publishes score/band/multipliers (`reputation.ts:351-370`). |
| Ledger/NAV | No direct money from reputation multipliers in the lending path. |
| Symbols | `reputation.ts#COUNTERPARTY/#reputationTermsMultiplier/#recordDefaultReputation`; `credit.ts#recordLoanDefaultConsequences`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| `recordDefaultReputation` remembers a default | source-verified | Called by `recordLoanDefaultConsequences`, with a rating event (OL default path). |
| Multipliers change terms from persisted standing | **source-verified refutation** | `reputationTermsMultiplier` has live callers in buyer-standing, elevator, consultation, input-market — **not** in `creditRateBps` or `interestAccrualNight`. OL-02. |

**Finding OL-02 (Medium):** apply `getReputationScore(state, LENDER_REPUTATION_KEY)` through `reputationTermsMultiplier` in `creditRateBps`/`interestAccrualNight` or document the multiplier as buyer-side-only. **Regressions:** positive — a lender default widens the next draw's rate; negative — a neutral-score farm keeps the published prime + rating spread.
