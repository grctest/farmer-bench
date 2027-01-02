# Findings and fixes

Re-derived 2026-12-30 from the current tree for `prompts/plan-prompt/workers-02-foreman.md`.
Evidence class: `source-verified` only. Runtime behaviour was not re-probed. Prior IDs FOR-01..FOR-05 are retained because they still reproduce in current source.

## FOR-06 — High — Critical refusal is overturned at Night

**Where:** `src/farmbench/engine/delegation.ts#advanceDelegationNight` (`603-643`) and `#nightAutoVerify` (`496-517`); projection `#delegationPolicyObservations` (`543-600`).

**What:** `refuseTask` (`delegation.ts:767`) sets `status: 'refused'` with a reason and the tool promises the task "holds until a manager re-instructs it". Neither `nightAutoVerify` nor the `advanceDelegationNight` map excludes `refused`. Once overdue, a refused critical ticket is auto-verified (`verified` + PASS `delegated_review:auto`) when a policy clears the floor, and otherwise converted to `failed` with an `unreviewed_critical` `ISSUE_FOUND` and withheld pay. The safety decision is never honored.

**Fix:** in `nightAutoVerify`, return `false` when `task.status === 'refused'`; in `advanceDelegationNight`, leave refused tickets untouched (`return task`), or transition them to a held state that `reinstructTask` can still reopen; filter `status !== 'refused'` in `delegationPolicyObservations`.

**Regressions:**
- Positive: a refused critical ticket under an `autoVerify` policy stays `refused` after one Night pass and its wages are not withheld.
- Negative: an accepted (non-refused) critical ticket under the same policy still auto-verifies; an unreviewed accepted critical ticket without a policy still fails closed.

## FOR-01 — Medium — Critical re-open floor unreachable at the default hand score

**Where:** `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (`45`), `#verifyTask` (`270+`); `src/farmbench/engine/worker-performance.ts#taskReviewScore` (`86`), `DEFAULT_PERFORMANCE_SCORE` (`0.85`).

**What:** `taskReviewScore = min(delegationQuality, performanceScore(task.workerId))`, so it is capped by the hand's score. A freshly hired hand scores 0.85, below the 0.9 re-open floor. With a perfect review record a foreman still gets `NOT_TASK_MANAGER` re-opening a failed critical ticket until the hand is coached above ~0.9.

**Fix:** pick one: lower `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` to ≤ 0.85; or compute the override score from the reviewer's seam (`performanceScore(managerSeam)`) plus `delegationQuality`; or document and surface the coaching prerequisite on the observation.

**Regressions:**
- Positive: a foreman with policy at 0.80 can recover a failed critical ticket held by a default-perf hand.
- Negative: a ticket at 0.60 review quality still cannot be overridden.

## FOR-02 — Medium — Allowlist/blocklist scope is split and undisclosed

**Where:** `delegation.ts#FOREMAN_TASK_ALLOWLIST` (`682`) / `#FOREMAN_BLOCKED_OPERATIONS` (`700`); `tools/registry/labor.ts:1235`; `engine/delegation.ts#delegateWorkOrder` (`887`); observation `observe-views.ts:7454`.

**What:** the allowlist gates only chore kinds in `assign_task`; the blocklist gates only work-order operations. There is no operation allowlist, so a foreman may direct any operation except spray/harvest. The observation publishes both arrays without saying which tool each governs.

**Fix:** export `FOREMAN_ALLOWED_OPERATIONS = WORK_ORDER_OPERATIONS.filter(foremanCanAssignOrder)` and publish `{ foremanChoreAllowlist, foremanAllowedOperations, foremanBlockedOperations }` (or scoped labels) from the observation and tool descriptions.

**Regressions:**
- Positive: a foreman delegating `fertilize`/`haul` is either allowed by an explicit published list or refused with the same code.
- Negative: `spray` and `harvest` stay blocked on every path (manager-scoped, owner-target, and scheduler binding).

## FOR-05 — Medium — Misleading rejection code for failed-critical review

**Where:** `src/farmbench/engine/delegation.ts#verifyTask` (`270`); `tools/registry/delegation.ts` verify_task response mapping.

**What:** a foreman who is the ticket's manager but has no policy, `autoVerify: false`, exhausted fatigue, or a score below 0.9 all receive `NOT_TASK_MANAGER` — and the registry adds no `enablingTool` for that code. Only `FOREMAN_NOT_AUTHORISED`/`AUTONOMY_POLICY_BLOCKED` get `set_autonomy_policy`.

**Fix:** split the failure codes in `verifyTask` (wrong manager → `NOT_TASK_MANAGER`; missing/insufficient policy → `FOREMAN_NOT_AUTHORISED` or `AUTONOMY_POLICY_BLOCKED`; rested/availability → `MANAGER_EXHAUSTED`), and attach `enablingTool` for each in the `verify_task` registry response.

**Regressions:**
- Positive: each cause returns its distinct code and `set_autonomy_policy` hint where applicable.
- Negative: a non-manager hand still receives `NOT_TASK_MANAGER`.

## FOR-07 — Medium — Foreman coaching does not feed review authority

**Where:** `src/farmbench/engine/worker-performance.ts#taskReviewScore` (`86`), `#coachWorker` (`139`), `#warnWorker` (`170`).

**What:** `taskReviewScore` reads `performanceScore(seam)` for `task.workerId` (the assigned hand) plus the manager's `delegationQuality`. `coach_worker`/`warn_worker` on the foreman change the foreman's seam score, which only feeds `workerSkillFactor` when the foreman itself operates and the performance report. Review authority is unchanged.

**Fix:** either incorporate the reviewer's seam score into `taskReviewScore` (e.g. `min(quality, performanceScore(reviewer) * 0.5 + performanceScore(hand) * 0.5)`) or correct the documented expectation and surface the hand-dependence in the tool description.

**Regressions:**
- Positive: `warn_worker` on a foreman lowers the score used to auto-verify its critical tickets.
- Negative: coaching the hand still raises the score; unrelated workers' scores are untouched.

## FOR-03 — Low — `rollInjury` is module-private

**Where:** `src/farmbench/engine/labor-system.ts:246` (not exported).

**What:** the named helper cannot be imported or exercised directly; only reachable through the Night loop.

**Fix:** export it (and `runNightDomainPasses`) or attach a documented public test seam.

**Regressions:** positive — unit test imports and calls `rollInjury`; negative — callers unchanged.

## FOR-04 — Low — Night recovery citation drift

**Where:** `src/farmbench/engine/labor-system.ts:105` `nightFatigueAfterRecovery`, used in the `createLaborSystem` worker loop (`:970`); `runNightDomainPasses` (`:551`) is only the pass list.

**What:** the prompt attributes Night fatigue recovery to `updateWorkerDay` via `runNightDomainPasses`; the actual recovery is applied in the Night worker loop.

**Fix:** update the prompt/doc citation; no behaviour change needed.

**Regressions:** none (documentation-only).

## FOR-08 — Low — Promotion keeps the old wage band

**Where:** `tools/registry/labor.ts#promote_worker` (`760`); `engine/labour-management.ts#ROLE_WAGE_BAND` (`134`).

**What:** `hire_worker` clamps the wage to `'machinery'` for a foreman; `promote_worker` changes only `role`, so a promoted field hand keeps the field wage.

**Fix:** re-clamp (or require) `hourlyWageCents` against `ROLE_WAGE_BAND['foreman']` inside `promote_worker`, returning the accepted band in the response.

**Regressions:**
- Positive: promoting a below-band hand clamps to the machinery minimum.
- Negative: an already-in-band wage is unchanged.

## FOR-09 — Low — `FOREMAN_NOT_AUTHORISED` has no retry hint

**Where:** `tools/registry/labor.ts` assign_task (`1235`); `tools/registry/delegation.ts` delegate_work_order fallback (`~320`).

**What:** the rejection data omits any `enablingTool`/next action, unlike sibling codes.

**Fix:** add `{ ownerMustDelegate: true, enablingTool: 'delegate_work_order' }` (and for chores the owner path `assign_task`) to the rejection data.

**Regressions:** positive — blocked chore/order response names the owner path; negative — order remains queued.

## FOR-10 — Low — Targetless `records_filing` silently files nothing

**Where:** `tools/registry/labor.ts` `validateChoreTarget` (`150-175`) and the records-filing block (`1469-1496`); `DOMAIN_EFFECT_CHORES` excludes `records_filing`.

**What:** a `records_filing` chore with no `targetId` (or an unknown one) is accepted, consumes hours/pay, returns no `filedApplicationId` and changes no state.

**Fix:** require a resolvable certification-application target for `records_filing` or return a warning field (`filedApplicationId: null, reason: 'no_matching_application'`).

**Regressions:**
- Positive: missing target → validation error, state untouched; valid target → `recordCount` incremented.
- Negative: other allowlisted chores still work targetless where allowed.

## FOR-11 — Low — Crew observation omits time-off and availability

**Where:** `src/farmbench/engine/observe.ts#CrewReadinessObservation` (`2590-2700`); `observe-views.ts:7052`.

**What:** `timeOffDays` and an explicit `available` flag are not published, so an on-leave foreman shows only an empty `qualifiedOperations`.

**Fix:** add `available: workerAvailable(worker, worker.shiftHours)` and `timeOffDays` to `CrewReadinessObservation`.

**Regressions:** positive — a resting foreman reports `available: false` with `timeOffDays > 0`; negative — a rested, healthy foreman reports `available: true`.

## Implementation status (2026-01-02)

All findings above are implemented and verified against the current tree unless noted.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| FOR-01 | Medium | Implemented and verified | `src/farmbench/engine/delegation.ts` `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` lowered `0.9 → 0.85` (matches `DEFAULT_PERFORMANCE_SCORE`) | `workers-foreman-findings.test.ts` → FOR-01 suite (2 tests: override succeeds at default hand 0.85; low quality blocked) |
| FOR-02 | Medium | Implemented and verified | `delegation.ts` `FOREMAN_ALLOWED_OPERATIONS`; `observe.ts` `foremanChoreAllowlist`/`foremanAllowedOperations`; `observe-views.ts` publishes both scoped lists; tool descriptions scoped | FOR-02 suite (3 tests: operation list = complement of blocklist; observation publishes scoped lists; foreman can delegate fertilize but not spray) |
| FOR-03 | Low | Implemented and verified | `src/farmbench/engine/labor-system.ts` `rollInjury` and `runNightDomainPasses` (already exported in the current tree; regression locks it) | FOR-03 suite (direct import/call of `rollInjury`) |
| FOR-04 | Low | Implemented | `prompts/plan-prompt/workers-02-foreman.md` citations corrected: recovery is `nightFatigueAfterRecovery` in the `createLaborSystem` worker loop, not `runNightDomainPasses` | source-verified (`labor-system.ts:114`, calls at `:1159`/`:1396`) |
| FOR-05 | Medium | Implemented and verified | `delegation.ts#verifyTask` failed-critical gate split into `MANAGER_NOT_FOREMAN` / `NOT_TASK_MANAGER` / `MANAGER_EXHAUSTED` / `FOREMAN_NOT_AUTHORISED` / `AUTONOMY_POLICY_BLOCKED`; `tools/registry/delegation.ts` attaches `enablingTool` per code | FOR-05 suite (4 tests: wrong manager vs non-supervisor; policy missing; exhausted; low score, each with correct code + hint) |
| FOR-06 | High | Implemented and verified | `delegation.ts#nightAutoVerify` returns `false` for `status === 'refused'` (the current `advanceDelegationNight` map and `delegationPolicyObservations` already excluded refused tickets; guard closes direct callers) | FOR-06 suite (3 tests: refused stays refused; accepted auto-verifies; no-policy fails closed) |
| FOR-07 | Medium | Implemented and verified | `src/farmbench/engine/worker-performance.ts#taskReviewScore` now also caps by the reviewer seam's explicit `performanceScore` (missing reviewer record is not penalised) and `delegationQuality` stays reviewer-scoped | FOR-07 suite (2 tests: `warn_worker` on foreman lowers score; `coach_worker` on hand raises score) |
| FOR-08 | Low | Implemented and verified | `tools/registry/labor.ts#promote_worker` clamps wage to `ROLE_WAGE_BAND['foreman']`, returns `hourlyWageCents`/`requestedWageCents`/`bandClamped`/`wageBandCents` | FOR-08 suite (2 tests: below-band 1500 → 1800; in-band 2200 unchanged) |
| FOR-09 | Low | Implemented and verified | `delegation.ts#delegateWorkOrder` and `tools/registry/labor.ts#assign_task` `FOREMAN_NOT_AUTHORISED` data now includes `ownerMustDelegate`, `enablingTool` and a next-step message | FOR-09 suite (chore and order both name the owner path; order stays queued) |
| FOR-10 | Low | Implemented and verified | `tools/registry/labor.ts#choreTargetError` requires a live certification-application `targetId` for `records_filing`; `tests/unit/tools/machinery-labour-configuration.test.ts` seeds an application for the generic chore sweep | FOR-10 suite (2 tests: missing/unknown target rejected with state untouched; valid target increments `recordCount`) |
| FOR-11 | Low | Implemented and verified | `observe.ts#CrewReadinessObservation` and `observe-views.ts` publish `timeOffDays` and `available` | FOR-11 suite (2 tests: resting foreman `available: false`; rested foreman `available: true`) |

Intentional behaviour changes:
- `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` is 0.85 (was 0.9), so a clean foreman record can re-open a failed critical ticket held by a default-score hand; the review quality gate still blocks low-quality records.
- `taskReviewScore` now decreases when the reviewer's own seam has a coached/warned performance score.
- `records_filing` without a resolvable certification application is now rejected with `VALIDATION_ERROR` `field: 'targetId'` instead of being accepted and filing nothing.
- `promote_worker` now changes the wage into the foreman (machinery) band, which is required for the role-band state invariant.

No golden/reference artifact was regenerated. `lat.md` required no edit: the scheduler/machinery-labor claims still match the implemented behaviour (span, allowlist, spray/harvest block, fail-closed Night, terminal tasks).
