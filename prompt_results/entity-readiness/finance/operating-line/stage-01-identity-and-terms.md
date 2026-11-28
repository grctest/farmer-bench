# Stage 1: Identity and terms — `operating line`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`operating line` is a revolving short-term credit line priced from `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`) with `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`credit.ts:78`); terms are state-derived in `get_credit_status`.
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
| Public tool / action + schema | `get_credit_status` / `get_insurance_status` / `get_options` with bounded args; caller rate/price echoed in `ignoredArgs`. |
| Registration and availability predicate | One registry entry per tool in `tools/registry/finance.ts`, `finance-credit.ts`, `insurance.ts`, `advanced-systems.ts`; provider-visible, finance/insurance/market domain. |
| Handler | Reads persisted state and publishes catalog/state-derived terms. |
| Engine mutation | None (identity is read-only). |
| Scheduler / Night caller | n/a for identity. |
| Persisted state and invariants | Terms live in catalog/engine constants, never in a caller label. |
| Observation / alert | Terms, next deadline, collateral status and `enablingTool` disclosed. |
| Ledger / NAV settlement | n/a for identity. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `operating line` | source-verified | `operating line` is a revolving short-term credit line priced from `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`) with `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`credit.ts:78`); terms are state-derived in `get_credit_status`. | present |
| Opening/pricing/night for `operating line` | source-verified | `borrow_operating_line` / `request_emergency_micro` debit once, record a unique position id and schedule disbursement from clock + lag. `creditDecision` (`credit.ts:215-273`) and `borrowOperatingLine` (`finance.ts:234-267`) price the draw from persisted prime and standing with integer cents. `finance/lending-night.ts#interestAccrualNight` accrues interest and rolls the line over with specific notice/payment days. | present |
| Observation for `operating line` | source-verified | `get_credit_status` and `buildObservation` disclose the position, rate, next due, collateral status and `enablingTool`. | present |
| Terms are catalog/state-derived, not caller-supplied | source-verified | engine/credit.ts#DEFAULT_PRIME_PCT:686 / engine/calibrated-finance.ts#RMA_DEADLINES:216 / engine/options.ts#optionPremiumCentsPerUnit:136 | present (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
