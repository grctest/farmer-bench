# Stage 6: Reputation and standing — `term loan`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Standing is remembered; the extent of its effect on instrument pricing is the subject of a finding.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | partial | source-verified | See trace/evidence matrix. |
| Reachable | partial | source-verified | See trace/evidence matrix. |
| Executed | partial | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | pass | source-verified | See trace/evidence matrix. |

**Stage findings:** TL-02.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | `reputation.ts#COUNTERPARTY`, `reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#recordDefaultReputation`. |
| Registration and availability predicate | Standing read from persisted state where wired. |
| Handler | Defaults remembered via `applyCreditRatingEvent` / `recordLoanDefaultConsequences`. |
| Engine mutation | Terms multipliers applied in buyer-side callers; lender-side wiring is a finding for credit pricing. |
| Scheduler / Night caller | Night default recording. |
| Persisted state and invariants | Standing persisted and invariant-safe. |
| Observation / alert | Status discloses recorded standing where wired. |
| Ledger / NAV settlement | No cash mint from standing. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `term loan` | source-verified | `term loan` is a collateral-backed amortising obligation whose terms come from `issueTermLoan`, `refinance_loan` and `creditDecision`; covenants live in `lender.ts#LENDER_COVENANTS` with `COVENANT_CHECK_DAY = 306`. | present |
| Opening/pricing/night for `term loan` | source-verified | `issueTermLoan` validates terms, checks duplicate ids and posts a balanced cash/liability pair; `request_credit` schedules disbursement from the clock. Principal, rate and repayment are computed from persisted state with `creditDecision` and integer cents, not a caller label. `finance/lending-night.ts` accrues interest, charges service fees and evaluates covenants from day 306 onward. | present |
| Observation for `term loan` | source-verified | `get_credit_status` and `buildObservation` disclose principal, rate, next payment, collateral and enabling tool. | present |
| Standing persisted and buyer-side multipliers live | source-verified | engine/reputation.ts#COUNTERPARTY, #reputationTermsMultiplier:112-114, #recordDefaultReputation | lender-side wiring open (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
