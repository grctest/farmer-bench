# Stage 8: Failure modes and recovery — `operating line`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

All named guard paths are specific and non-destructive with an actionable recovery.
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

**Stage findings:** OL-03, OL-04.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Guard paths: insufficient cash, ineligible collateral, missed notice, covenant breach, forged price, duplicate settlement, blocked sale. |
| Registration and availability predicate | Guards precede mutation; enablingTool disclosed. |
| Handler | Engine validation errors mapped to specific result codes. |
| Engine mutation | Rejections non-destructive; no cash mint. |
| Scheduler / Night caller | Night re-evaluates after enabling action. |
| Persisted state and invariants | `assertStateInvariants` holds across rejection/retry. |
| Observation / alert | Specific codes and reasons. |
| Ledger / NAV settlement | No posting on rejection. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `operating line` | source-verified | `operating line` is a revolving short-term credit line priced from `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`) with `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`credit.ts:78`); terms are state-derived in `get_credit_status`. | present |
| Opening/pricing/night for `operating line` | source-verified | `borrow_operating_line` / `request_emergency_micro` debit once, record a unique position id and schedule disbursement from clock + lag. `creditDecision` (`credit.ts:215-273`) and `borrowOperatingLine` (`finance.ts:234-267`) price the draw from persisted prime and standing with integer cents. `finance/lending-night.ts#interestAccrualNight` accrues interest and rolls the line over with specific notice/payment days. | present |
| Observation for `operating line` | source-verified | `get_credit_status` and `buildObservation` disclose the position, rate, next due, collateral status and `enablingTool`. | present |
| Guard paths specific, non-destructive, recoverable | source-verified | engine/ledger.ts; engine/lender.ts; engine/state/invariants.ts#assertStateInvariants | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
