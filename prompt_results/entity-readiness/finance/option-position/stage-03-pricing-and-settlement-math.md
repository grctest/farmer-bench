# Stage 3: Pricing and settlement math — `option position`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`shouldExerciseOption` and `settleOptionPosition` price exercise from the underlying and stored premium with integer cents; `optionSettlementCashFlowCents` is live in `financial-lifecycle.ts:93`.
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

**Stage findings:** OP-02, OP-03.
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
| Identity/terms for `option position` | source-verified | `option position` is a purchased option with premium and exercise decision; `optionPremiumCentsPerUnit` defaults volatility 20 with a catalog floor, and `get_options` exposes state-derived values. | present |
| Opening/pricing/night for `option position` | source-verified | `open_option` charges premium once, records a unique position id, dates, strike and expiry; rejected opens post nothing. `shouldExerciseOption` and `settleOptionPosition` price exercise from the underlying and stored premium with integer cents; `optionSettlementCashFlowCents` is live in `financial-lifecycle.ts:93`. `financial-lifecycle.ts` auto-settles/margin-calls options on the clock; expiry and premium decay run in Night. | present |
| Observation for `option position` | source-verified | `get_options` and `buildObservation` disclose the position, premium, expiry, collateral status and enabling tool. | present |
| Integer-cent settlement from persisted state | source-verified | engine/ledger.ts#validateEntries:398-415; engine/credit.ts#creditDecision; engine/insurance-engine.ts#indemnityCents; engine/options.ts#settleOptionPosition | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
