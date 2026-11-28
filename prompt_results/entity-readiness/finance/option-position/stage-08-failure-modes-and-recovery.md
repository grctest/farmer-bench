# Stage 8: Failure modes and recovery — `option position`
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

**Stage findings:** OP-03, OP-04.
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
| Identity/terms for `option position` | source-verified | `option position` is a purchased option with premium and exercise decision; `optionPremiumCentsPerUnit` defaults volatility 20 with a catalog floor, and `get_options` exposes state-derived values. | present |
| Opening/pricing/night for `option position` | source-verified | `open_option` charges premium once, records a unique position id, dates, strike and expiry; rejected opens post nothing. `shouldExerciseOption` and `settleOptionPosition` price exercise from the underlying and stored premium with integer cents; `optionSettlementCashFlowCents` is live in `financial-lifecycle.ts:93`. `financial-lifecycle.ts` auto-settles/margin-calls options on the clock; expiry and premium decay run in Night. | present |
| Observation for `option position` | source-verified | `get_options` and `buildObservation` disclose the position, premium, expiry, collateral status and enabling tool. | present |
| Guard paths specific, non-destructive, recoverable | source-verified | engine/ledger.ts; engine/lender.ts; engine/state/invariants.ts#assertStateInvariants | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
