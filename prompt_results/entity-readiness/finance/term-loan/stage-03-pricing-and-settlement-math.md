# Stage 3: Pricing and settlement math — `term loan`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Principal, rate and repayment are computed from persisted state with `creditDecision` and integer cents, not a caller label.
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

**Stage findings:** TL-03, TL-06.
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
| Identity/terms for `term loan` | source-verified | `term loan` is a collateral-backed amortising obligation whose terms come from `issueTermLoan`, `refinance_loan` and `creditDecision`; covenants live in `lender.ts#LENDER_COVENANTS` with `COVENANT_CHECK_DAY = 306`. | present |
| Opening/pricing/night for `term loan` | source-verified | `issueTermLoan` validates terms, checks duplicate ids and posts a balanced cash/liability pair; `request_credit` schedules disbursement from the clock. Principal, rate and repayment are computed from persisted state with `creditDecision` and integer cents, not a caller label. `finance/lending-night.ts` accrues interest, charges service fees and evaluates covenants from day 306 onward. | present |
| Observation for `term loan` | source-verified | `get_credit_status` and `buildObservation` disclose principal, rate, next payment, collateral and enabling tool. | present |
| Integer-cent settlement from persisted state | source-verified | engine/ledger.ts#validateEntries:398-415; engine/credit.ts#creditDecision; engine/insurance-engine.ts#indemnityCents; engine/options.ts#settleOptionPosition | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
