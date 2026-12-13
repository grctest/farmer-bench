# Findings and fixes

Five findings: **0 Critical · 0 High · 1 Medium · 4 Low**. Every entry names an exact source symbol and a positive and negative regression scenario. No source, test, catalog, config or `lat.md` file was modified by this audit.

## FOR-01 (Medium) — Critical-override floor is unreachable at default performance

- Evidence: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` (`delegation.ts:41-42`) compared with `taskReviewScore` (`delegation.ts:296-307`); `taskReviewScore = min(delegationQuality, performanceScore(seam of task.workerId))` (`worker-performance.ts:86-106`); `DEFAULT_PERFORMANCE_SCORE = 0.85` (`worker-performance.ts:27`). The foreman's own performance is never part of the score.
- Impact: a foreman cannot override a failed critical review for any hand at default performance, however good the foreman is; the advertised refinement is effectively dead until the hand is coached above 0.9.
- Fix: include the reviewer's performance in the score (e.g. `min(delegationQuality, performanceScore(reviewerSeam))`) or lower/publish the floor against the hand's achievable band.
- Positive regression: a foreman with `performanceScore ≥ 0.9` reviewing a hand at default performance can override a failed critical task.
- Negative regression: a foreman without `autoVerify`, or below the floor, still gets `AUTONOMY_POLICY_BLOCKED`.

## FOR-02 (Low) — Two assignment authorities, chore allowlist and operation blocklist

- Evidence: `FOREMAN_TASK_ALLOWLIST`/`foremanCanAssign` (`delegation.ts:524-539`) enforced in `assign_task` (`tools/registry/labor.ts:1210-1220`); `FOREMAN_BLOCKED_OPERATIONS`/`foremanCanAssignOrder` (`delegation.ts:541-552`) enforced in `delegateWorkOrder` (`722-724`) and at binding (`scheduler/index.ts:318-321`).
- Impact: the vocabularies do not overlap, so a foreman may delegate any work-order operation except spray/harvest while every non-allowlisted chore is refused; no single document states the combined authority.
- Fix: publish the combined authority in one predicate (e.g. `foremanAuthorityFor(kindOrOperation)`) and document it in the tool description.
- Positive regression: a foreman delegating a `plant` order succeeds while `assign_task` for a non-allowlisted chore fails.
- Negative regression: spray/harvest are refused by both surfaces.

## FOR-03 (Low) — `rollInjury` has no direct seam

- Evidence: `rollInjury` is a module-private function (`labor-system.ts:253-323`), reachable only through the Night pass.
- Impact: deterministic audit/testing of foreman injury requires driving a whole Night.
- Fix: export a pure injury-roll helper (draw + thresholds) and keep the Night pass as the state writer.
- Positive regression: a unit test can force a serious injury from a fixed seed.
- Negative regression: an uninjured Night leaves state unchanged.

## FOR-04 (Low) — Stale Night-helper citation

- Evidence: the delegation Night pass is `advanceDelegationNight` (`delegation.ts:429-521`), invoked from `runNightDomainPasses` (`labor-system.ts:533-572`).
- Fix: update the contract/docs to cite `advanceDelegationNight` for delegation and `runNightDomainPasses` for the containing pass.
- Positive regression: documentation references resolve.
- Negative regression: Night behavior is unchanged.

## FOR-05 (Low) — Misleading rejection code on failed-critical review

- Evidence: `verifyTask` returns `NOT_TASK_MANAGER` when the reviewer is a foreman who is the task manager but lacks override conditions (`delegation.ts:305-307`).
- Impact: the agent is pointed at the wrong recovery (it is the manager; it needs policy/score).
- Fix: return `AUTONOMY_POLICY_BLOCKED` (or `FOREMAN_NOT_AUTHORISED`) with the enabling tool when `reviewerId === task.managerId` but `foremanOverride` is false.
- Positive regression: the rejection names `set_autonomy_policy`.
- Negative regression: a genuinely wrong reviewer still gets `NOT_TASK_MANAGER`.

## Re-verified prior findings (not re-reported)

- The earlier run's NEW-01 (Night auto-verify ignored foreman availability/employment) is fixed: `advanceDelegationNight` checks `canSupervise`, `supervisorAvailable` and the manager seam (`delegation.ts:463-470`).
- NEW-02 (haul review not scoped to the operator's manager) is fixed: `verifyTask` checks `managerFor(state, order.operatorId) !== reviewerId` for non-owner reviewers (`delegation.ts:252-259`).
