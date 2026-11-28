# Stage 3: Pricing and settlement math — `operating line`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`creditDecision` (`credit.ts:215-273`) and `borrowOperatingLine` (`finance.ts:234-267`) price the draw from persisted prime and standing with integer cents.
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

**Stage findings:** OL-03.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Settlement/exercise tools; no caller price or premium accepted. |
| Registration and availability predicate | Pricing helpers are engine-authoritative and bounded. |
| Handler | `creditDecision`, `indemnityCents`, `settleOptionPosition`, `optionPremiumCentsPerUnit` from persisted state. |
| Engine mutation | Integer-cent cash legs; no caller-supplied rate/premium/posting. |
| Scheduler / Night caller | Night settlement calls the same helpers. |
| Persisted state and invariants | Balanced ledger; safe-integer amounts enforced at `ledger.ts#validateEntries:398-415`. |
| Observation / alert | Quote basis disclosed. |
| Ledger / NAV settlement | Cash and liabilities post once. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `operating line` | source-verified | `operating line` is a revolving short-term credit line priced from `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`) with `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`credit.ts:78`); terms are state-derived in `get_credit_status`. | present |
| Opening/pricing/night for `operating line` | source-verified | `borrow_operating_line` / `request_emergency_micro` debit once, record a unique position id and schedule disbursement from clock + lag. `creditDecision` (`credit.ts:215-273`) and `borrowOperatingLine` (`finance.ts:234-267`) price the draw from persisted prime and standing with integer cents. `finance/lending-night.ts#interestAccrualNight` accrues interest and rolls the line over with specific notice/payment days. | present |
| Observation for `operating line` | source-verified | `get_credit_status` and `buildObservation` disclose the position, rate, next due, collateral status and `enablingTool`. | present |
| Integer-cent settlement from persisted state | source-verified | engine/ledger.ts#validateEntries:398-415; engine/credit.ts#creditDecision; engine/insurance-engine.ts#indemnityCents; engine/options.ts#settleOptionPosition | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
