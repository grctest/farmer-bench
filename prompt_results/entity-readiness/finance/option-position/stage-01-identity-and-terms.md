# Stage 1: Identity and terms — `option position`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`option position` is a purchased option with premium and exercise decision; `optionPremiumCentsPerUnit` defaults volatility 20 with a catalog floor, and `get_options` exposes state-derived values.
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
| Identity/terms for `option position` | source-verified | `option position` is a purchased option with premium and exercise decision; `optionPremiumCentsPerUnit` defaults volatility 20 with a catalog floor, and `get_options` exposes state-derived values. | present |
| Opening/pricing/night for `option position` | source-verified | `open_option` charges premium once, records a unique position id, dates, strike and expiry; rejected opens post nothing. `shouldExerciseOption` and `settleOptionPosition` price exercise from the underlying and stored premium with integer cents; `optionSettlementCashFlowCents` is live in `financial-lifecycle.ts:93`. `financial-lifecycle.ts` auto-settles/margin-calls options on the clock; expiry and premium decay run in Night. | present |
| Observation for `option position` | source-verified | `get_options` and `buildObservation` disclose the position, premium, expiry, collateral status and enabling tool. | present |
| Terms are catalog/state-derived, not caller-supplied | source-verified | engine/credit.ts#DEFAULT_PRIME_PCT:686 / engine/calibrated-finance.ts#RMA_DEADLINES:216 / engine/options.ts#optionPremiumCentsPerUnit:136 | present (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
