# Stage 3: Pricing and settlement math — `crop insurance policy`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`indemnityCents` prices settlement from persisted guarantee/actual bushels, price and insured acres with integer cents; `preventedPlantingCents` 0.55 is live.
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

**Stage findings:** CI-01.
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
| Identity/terms for `crop insurance policy` | source-verified | `crop insurance policy` is a per-crop policy with notice and claim deadlines; `createInsurancePolicy` defaults are days 15/137/200 but the live tool passes `RMA_DEADLINES` 74/196/227, and `preventedPlantingCents` factor 0.55 is current. | present |
| Opening/pricing/night for `crop insurance policy` | source-verified | `enroll_insurance` checks notices/deadlines, debits premium once and records a unique policy id with dates; a rejected enrollment posts nothing. `indemnityCents` prices settlement from persisted guarantee/actual bushels, price and insured acres with integer cents; `preventedPlantingCents` 0.55 is live. `finance/insurance-night.ts` settles at day 365, detects over-insurance fraud, charges premium on due day and posts notices/appeals. | present |
| Observation for `crop insurance policy` | source-verified | `get_insurance_status` and `buildObservation` disclose policy terms, deadlines, hold flags and enabling tool. | present |
| Integer-cent settlement from persisted state | source-verified | engine/ledger.ts#validateEntries:398-415; engine/credit.ts#creditDecision; engine/insurance-engine.ts#indemnityCents; engine/options.ts#settleOptionPosition | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
