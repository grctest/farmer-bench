# Stage 4: Nightly life and deadlines — `operating line`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`finance/lending-night.ts#interestAccrualNight` accrues interest and rolls the line over with specific notice/payment days.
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

**Stage findings:** OL-04.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Night lifecycle via `finance/lending-night.ts`, `finance/insurance-night.ts`, `financial-lifecycle.ts`. |
| Registration and availability predicate | Night pass runs on every tick. |
| Handler | Accrual, premium decay, notice and payment days from persisted state. |
| Engine mutation | Posts interest/fees/fines with specific day codes and notices. |
| Scheduler / Night caller | `runTick` → Night systems. |
| Persisted state and invariants | Deadlines/notice days persisted; invariant guard holds. |
| Observation / alert | Notices and upcoming obligations disclosed. |
| Ledger / NAV settlement | Posts once per due day. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `operating line` | source-verified | `operating line` is a revolving short-term credit line priced from `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`) with `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`credit.ts:78`); terms are state-derived in `get_credit_status`. | present |
| Opening/pricing/night for `operating line` | source-verified | `borrow_operating_line` / `request_emergency_micro` debit once, record a unique position id and schedule disbursement from clock + lag. `creditDecision` (`credit.ts:215-273`) and `borrowOperatingLine` (`finance.ts:234-267`) price the draw from persisted prime and standing with integer cents. `finance/lending-night.ts#interestAccrualNight` accrues interest and rolls the line over with specific notice/payment days. | present |
| Observation for `operating line` | source-verified | `get_credit_status` and `buildObservation` disclose the position, rate, next due, collateral status and `enablingTool`. | present |
| Night lifecycle runs from clock and persisted state | source-verified | engine/finance/lending-night.ts; engine/finance/insurance-night.ts; engine/financial-lifecycle.ts | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
