# Stage 5: Cross-instrument gates — `option position`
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
| Identity/terms for `option position` | source-verified | `option position` is a purchased option with premium and exercise decision; `optionPremiumCentsPerUnit` defaults volatility 20 with a catalog floor, and `get_options` exposes state-derived values. | present |
| Opening/pricing/night for `option position` | source-verified | `open_option` charges premium once, records a unique position id, dates, strike and expiry; rejected opens post nothing. `shouldExerciseOption` and `settleOptionPosition` price exercise from the underlying and stored premium with integer cents; `optionSettlementCashFlowCents` is live in `financial-lifecycle.ts:93`. `financial-lifecycle.ts` auto-settles/margin-calls options on the clock; expiry and premium decay run in Night. | present |
| Observation for `option position` | source-verified | `get_options` and `buildObservation` disclose the position, premium, expiry, collateral status and enabling tool. | present |
| Lien/covenant/insurance gates at every sale or payment outlet | source-verified | engine/lender.ts#lienSaleGuard:661-691, #COVENANT_CHECK_DAY:88, insurance-maintained :374-378 | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; no runtime-success claim.
