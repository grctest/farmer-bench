# Stage 6: Reputation and standing — `operating line`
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

**Stage findings:** OL-02.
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
| Identity/terms for `operating line` | source-verified | `operating line` is a revolving short-term credit line priced from `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`) with `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`credit.ts:78`); terms are state-derived in `get_credit_status`. | present |
| Opening/pricing/night for `operating line` | source-verified | `borrow_operating_line` / `request_emergency_micro` debit once, record a unique position id and schedule disbursement from clock + lag. `creditDecision` (`credit.ts:215-273`) and `borrowOperatingLine` (`finance.ts:234-267`) price the draw from persisted prime and standing with integer cents. `finance/lending-night.ts#interestAccrualNight` accrues interest and rolls the line over with specific notice/payment days. | present |
| Observation for `operating line` | source-verified | `get_credit_status` and `buildObservation` disclose the position, rate, next due, collateral status and `enablingTool`. | present |
| Standing persisted and buyer-side multipliers live | source-verified | engine/reputation.ts#COUNTERPARTY, #reputationTermsMultiplier:112-114, #recordDefaultReputation | lender-side wiring open (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
