# Stage 7: Observation and alerts — `operating line`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`get_credit_status` and `buildObservation` disclose the position, rate, next due, collateral status and `enablingTool`.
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

**Stage findings:** OL-01.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Status tool plus `buildObservation` with next due/deadline, collateral and enabling tool. |
| Registration and availability predicate | Provider-visible status entry. |
| Handler | Reads persisted position and terms. |
| Engine mutation | None for observation. |
| Scheduler / Night caller | Night notices feed observations. |
| Persisted state and invariants | n/a. |
| Observation / alert | Hidden covenant breach / margin call would be agent friction (finding where applicable). |
| Ledger / NAV settlement | n/a. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `operating line` | source-verified | `operating line` is a revolving short-term credit line priced from `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`) with `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`credit.ts:78`); terms are state-derived in `get_credit_status`. | present |
| Opening/pricing/night for `operating line` | source-verified | `borrow_operating_line` / `request_emergency_micro` debit once, record a unique position id and schedule disbursement from clock + lag. `creditDecision` (`credit.ts:215-273`) and `borrowOperatingLine` (`finance.ts:234-267`) price the draw from persisted prime and standing with integer cents. `finance/lending-night.ts#interestAccrualNight` accrues interest and rolls the line over with specific notice/payment days. | present |
| Observation for `operating line` | source-verified | `get_credit_status` and `buildObservation` disclose the position, rate, next due, collateral status and `enablingTool`. | present |
| Status and observation disclose terms/deadline/collateral/enabling tool | source-verified | tools/registry/finance.ts#get_credit_status:930-1025; tools/registry/insurance.ts; tools/registry/advanced-systems.ts; engine/observe.ts#buildObservation | present (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
