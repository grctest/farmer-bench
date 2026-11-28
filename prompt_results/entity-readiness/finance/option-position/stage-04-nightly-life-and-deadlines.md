# Stage 4: Nightly life and deadlines — `option position`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`financial-lifecycle.ts` auto-settles/margin-calls options on the clock; expiry and premium decay run in Night.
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
| Identity/terms for `option position` | source-verified | `option position` is a purchased option with premium and exercise decision; `optionPremiumCentsPerUnit` defaults volatility 20 with a catalog floor, and `get_options` exposes state-derived values. | present |
| Opening/pricing/night for `option position` | source-verified | `open_option` charges premium once, records a unique position id, dates, strike and expiry; rejected opens post nothing. `shouldExerciseOption` and `settleOptionPosition` price exercise from the underlying and stored premium with integer cents; `optionSettlementCashFlowCents` is live in `financial-lifecycle.ts:93`. `financial-lifecycle.ts` auto-settles/margin-calls options on the clock; expiry and premium decay run in Night. | present |
| Observation for `option position` | source-verified | `get_options` and `buildObservation` disclose the position, premium, expiry, collateral status and enabling tool. | present |
| Night lifecycle runs from clock and persisted state | source-verified | engine/finance/lending-night.ts; engine/finance/insurance-night.ts; engine/financial-lifecycle.ts | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
