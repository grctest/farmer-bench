# Stage 4 - Effective

**Gate:** the intended variable changes and dependent reads consume persisted truth.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Review outcome changes pay | `settleWorkerPay` withholds on `reviewState` failed/bad (`src/farmbench/engine/labor.ts:391-433`) | source-verified |
| Critical override requires autoVerify AND score >= 0.9 | `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` (`delegation.ts:41`), compared to `taskReviewScore` (`delegation.ts:330-345`) | source-verified |
| Review score is bounded by hand performance | `taskReviewScore = min(delegationQuality, performanceScore(seam))` (`src/farmbench/engine/worker-performance.ts:86-100`) | source-verified |
| Default values make 0.9 unreachable | `DEFAULT_PERFORMANCE_SCORE = 0.85`, `DEFAULT_DELEGATION_QUALITY = 0.5` (`worker-performance.ts:27-29`, `:53-66`) | source-verified |
| No policy blocks review | `FOREMAN_NOT_AUTHORISED` when no threshold and no autoVerify are set (`delegation.ts:370-380`) | source-verified |

## Trace

- Public tool/action: `verify_task`, `set_autonomy_policy`, `coach_worker`, `warn_worker`.
- Registry entry: performance entries.
- Schema: threshold 0..1, autoVerify boolean.
- Availability predicate: employed foreman, available.
- Handler: `verifyTask` → `advanceDelegationNight`.
- Engine mutation: review state, withheld pay, performance score.
- Scheduler/Night caller: delegation Night pass.
- Persisted state/invariants: `workerSeams`.
- Observation/alert: `AUTONOMY_POLICY_BLOCKED`, `NOT_TASK_MANAGER`.
- Ledger/NAV settlement: withheld wages.
- Exact source symbols: `taskReviewScore`, `setAutonomyPolicy`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
- Evidence class: source-verified.

## Assessment

Partial. The review gate is real and fails closed, but the advertised foreman critical override is dead at default values: `performanceScore` defaults to 0.85 and `delegationQuality` to 0.5, so `taskReviewScore` cannot reach 0.9 without a long, perfect review record. See F-FOR-A1.
