# Stage 7: Observation and alerts — `option position`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`get_options` and `buildObservation` disclose the position, premium, expiry, collateral status and enabling tool.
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

**Stage findings:** OP-01.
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
| Identity/terms for `option position` | source-verified | `option position` is a purchased option with premium and exercise decision; `optionPremiumCentsPerUnit` defaults volatility 20 with a catalog floor, and `get_options` exposes state-derived values. | present |
| Opening/pricing/night for `option position` | source-verified | `open_option` charges premium once, records a unique position id, dates, strike and expiry; rejected opens post nothing. `shouldExerciseOption` and `settleOptionPosition` price exercise from the underlying and stored premium with integer cents; `optionSettlementCashFlowCents` is live in `financial-lifecycle.ts:93`. `financial-lifecycle.ts` auto-settles/margin-calls options on the clock; expiry and premium decay run in Night. | present |
| Observation for `option position` | source-verified | `get_options` and `buildObservation` disclose the position, premium, expiry, collateral status and enabling tool. | present |
| Status and observation disclose terms/deadline/collateral/enabling tool | source-verified | tools/registry/finance.ts#get_credit_status:930-1025; tools/registry/insurance.ts; tools/registry/advanced-systems.ts; engine/observe.ts#buildObservation | present (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
