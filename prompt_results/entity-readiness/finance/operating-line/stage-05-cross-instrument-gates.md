# Stage 5: Cross-instrument gates — `operating line`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Lien, covenant and insurance-maintained gates apply at every relevant sale/payment outlet.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | pass | source-verified | See trace/evidence matrix. |
| Reachable | pass | source-verified | See trace/evidence matrix. |
| Executed | pass | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | pass | source-verified | See trace/evidence matrix. |

**Stage findings:** none.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE`, covenant checks at day 306. |
| Registration and availability predicate | Every sale/payment outlet consults the guard. |
| Handler | `lender.ts#lienSaleGuard:661-691`, covenant step-up `#covenantNight:788+`, insurance-maintained gate `:374-378`. |
| Engine mutation | Blocked sales post nothing; covenant breach remembered. |
| Scheduler / Night caller | Night covenant evaluation from `COVENANT_CHECK_DAY`. |
| Persisted state and invariants | `assertStateInvariants` holds; no sale without release. |
| Observation / alert | Breach and cure-by-day disclosed. |
| Ledger / NAV settlement | Cash/asset legs gated consistently. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `operating line` | source-verified | `operating line` is a revolving short-term credit line priced from `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`) with `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`credit.ts:78`); terms are state-derived in `get_credit_status`. | present |
| Opening/pricing/night for `operating line` | source-verified | `borrow_operating_line` / `request_emergency_micro` debit once, record a unique position id and schedule disbursement from clock + lag. `creditDecision` (`credit.ts:215-273`) and `borrowOperatingLine` (`finance.ts:234-267`) price the draw from persisted prime and standing with integer cents. `finance/lending-night.ts#interestAccrualNight` accrues interest and rolls the line over with specific notice/payment days. | present |
| Observation for `operating line` | source-verified | `get_credit_status` and `buildObservation` disclose the position, rate, next due, collateral status and `enablingTool`. | present |
| Lien/covenant/insurance gates at every sale or payment outlet | source-verified | engine/lender.ts#lienSaleGuard:661-691, #COVENANT_CHECK_DAY:88, insurance-maintained :374-378 | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; no runtime-success claim.
