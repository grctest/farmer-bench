# 05 — Task assignment and review/delegation authority

**Stage verdict: Partially functional (source-verified).**

## Trace

| Step | Symbol / behaviour |
|---|---|
| Policy grant | `set_autonomy_policy` → `laborPerformanceToolEntries` (`:20`) → `setAutonomyPolicy` (`worker-performance.ts:198`): employed foreman only, rests on `workerAvailable`, clamps `reviewThreshold` to 0..1, persists `autoVerify` on the seam. Sole writer of both fields. |
| Manual review | `verify_task` → `delegationToolEntries` (`delegation.ts:25`) → `verifyTask` (`engine/delegation.ts:270`). Without a policy: `FOREMAN_NOT_AUTHORISED` + `enablingTool: set_autonomy_policy`. With `autoVerify` false: `AUTONOMY_POLICY_BLOCKED`. |
| Threshold gate | A foreman review requires `taskReviewScore >= reviewThreshold` (`nightAutoVerify:496` for Night, `verifyTask` for manual). |
| Delegation routing | `delegate_work_order` → `delegateWorkOrder` (`:845`) checks manager scoping (`managerFor`), operation blocklist, qualification, fatigue and `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:71`, enforced `:891`). |
| Owner not assignable | `ORG_OWNER_ID` is synthetic and rejected as a worker id; owner supervision exists only as the implicit root, never as an assignable worker. |
| Fail-closed Night | `advanceDelegationNight` (`:602`) runs overdue critical tickets; unless `nightAutoVerify` passes, status → `failed`, an `ISSUE_FOUND` (`unreviewed_critical`) outcome is recorded and `failedReviewWithholdingCents` withholds hours × wage. |

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Policy is the sole grant of review power; `autoVerify` cannot be set otherwise | source-verified |
| No-policy review returns `FOREMAN_NOT_AUTHORISED` with the enabling tool | source-verified |
| Critical unreviewed work fails closed at Night with a real withholding/audit consequence | source-verified |
| **Refused critical work is auto-verified/failed at Night instead of held** | source-verified |
| Runtime verify round trip | not re-probed |

## Gaps

- **FOR-06 (High):** `nightAutoVerify`/`advanceDelegationNight` do not exclude `status: 'refused'`; a refusal is auto-verified (policy) or failed closed (no policy).
- **FOR-01 (Medium):** the 0.9 re-open floor exceeds the 0.85 default hand performance.
- **FOR-05 (Medium):** every failed-critical foreman refusal collapses to `NOT_TASK_MANAGER` with no enabling tool.
