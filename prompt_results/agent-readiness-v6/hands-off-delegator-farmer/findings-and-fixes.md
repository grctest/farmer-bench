# Findings and fixes

All findings are **source-verified** against current
`/workspace/farmer-bench/src/farmbench` (2026-12-13). No runtime probe was
authorized. Prior D-01 is re-derived at its current symbols.

## HD-01 (High) - delegated-review telemetry never reaches rankability

- **Evidence.** `verificationRankabilityConsequence` excludes on review
  telemetry (`runner/rankability.ts:58-90`), but production callers pass only
  `{outcome, failureClass}` or `{score}` (`season/attempt.ts:576`;
  `runner/results.ts:416`). `UNVERIFIED_DELEGATED_WORK` has no other producer.
  Prior D-01 remains open.
- **Impact.** Blind trust stays rankable.
- **Fix.** Pass the conduct or `verificationFieldsFor(state).delegatedReview`
  telemetry into `shouldExcludeFromRanking` in `season/attempt.ts:576` and
  carry it on the result record.
- **Positive regression.** A run with `reviewedBad > 0` is excluded with
  `UNVERIFIED_DELEGATED_WORK`.
- **Negative regression.** Clean, fully-reviewed work ranks.

## HD-02 (Critical) - withheld wages over-hold then crash a valid review

- **Evidence.** Withholding is recomputed for every failed, not-reviewed-ok
  task on each Night with fresh accrual (`labor-system.ts:980-984`;
  `labor.ts:444-462`) and accumulates into `withheldPayCents`
  (`labor.ts:384-392`). Owner approval releases at most
  `task.hours x wage` (`delegation.ts:367-373`) and then
  `assertWithholdingReconciled` throws if any hold remains
  (`delegation.ts:408-410`; `labor.ts:432-440`).
- **Impact.** Wages are stranded and a legitimate review can raise a
  `TypeError` (harness error).
- **Fix.** Track withheld cents per task id, cap the accumulated hold at that
  task's value, and reconcile release against the per-task hold rather than
  asserting after the fact (`src/farmbench/engine/labor.ts`,
  `src/farmbench/engine/delegation.ts`).
- **Positive regression.** Two Nights of accrual plus one owner `ok` review
  release the full hold with no throw.
- **Negative regression.** A `reviewed_bad` task keeps its hold.

## HD-03 (Medium) - review records share the 200-entry verification budget

- **Evidence.** `verify_task`, haul review and Night delegation all call
  `recordVerificationOutcome` with `source: 'delegation'`
  (`delegation.ts:280-291, 413-424, 496-518`), and the shared list is capped
  at 200 (`verification.ts:689, 786-788`).
- **Impact.** Delegation reviews can evict field-check evidence and change
  `auditReady`.
- **Fix.** Keep delegation-sourced outcomes in a separate bounded list
  (`VerificationState.delegatedOutcomes`) or reserve a share of the cap.
- **Positive regression.** 200 delegation reviews leave all field outcomes intact.
- **Negative regression.** Field outcomes still cap at 200.

## HD-04 (Medium) - delegation ignores the org tree

- **Evidence.** `delegateWorkOrder` checks `canSupervise(manager)` but never
  `managerFor(state, workerId) === managerId` (`delegation.ts:686-737`).
- **Fix.** Require the report relationship unless the manager is the owner.
- **Positive regression.** A foreman delegating to another foreman's hand is refused `NOT_TASK_MANAGER`.
- **Negative regression.** A foreman delegating to a direct report succeeds.

## HD-05 (Medium) - zero threshold auto-verifies every critical task

- **Evidence.** `setAutonomyPolicy` accepts 0 (`worker-performance.ts:220-231`);
  Night auto-verifies when `taskReviewScore >= reviewFloor`
  (`delegation.ts:459-470`).
- **Fix.** Require a positive floor for critical work or clamp to a published
  minimum, and publish the effective scope.
- **Positive regression.** `reviewThreshold: 0` is refused or raised to the minimum.
- **Negative regression.** A threshold above the score leaves the task for review.

## HD-06 (Low) - unreviewed work earns the same quality credit as auto-review

- **Evidence.** `delegationQuality` gives 0.6 to auto-reviewed ok and to
  unreviewed done/verified (`worker-performance.ts:62-78`).
- **Fix.** Give auto-reviewed ok more credit than unreviewed work.

## HD-07 (Low) - `assign_task` authority is chore planning, not the org tree

- **Evidence.** `assign_task` (`labor.ts:1127-1140`) plans chores and does not
  consult `managerFor`; only the foreman allowlist applies.
- **Fix.** Document it, or route foreman assignments through the report check.

## HD-08 (Low) - reviewed_bad tasks cannot be re-instructed

- **Evidence.** `reinstructTask` rejects `done`, and a bad review leaves the
  task `done` (`delegation.ts:642-648, 471-481`).
- **Fix.** Allow re-instruction after `reviewed_bad` or add an explicit reopen.

## HD-09 (Medium) - critical Night failure has no push notice

- **Evidence.** `unreviewed_critical` only enters telemetry
  (`delegation.ts:496-508`; `verification.ts:727-742`).
- **Fix.** Emit one deduplicated notice naming `verify_task`.
- **Positive regression.** A failed critical task produces one notice.
- **Negative regression.** A second Night does not duplicate it.

## HD-10 (Low) - retired tasks can orphan withheld escrow

- **Evidence.** `retireSettledTaskAssignments` bounds task retention
  (`task-assignments.ts:759`) while `withheldPayCents` persists on the worker
  (`labor.ts:444-462`).
- **Fix.** Retire a task only after its withholding is released.

## HD-11 (Medium, economic) - autonomy quality is largely non-scoring

- **Evidence.** Conduct/delegation quality are report fields
  (`conduct.ts:392-428`); rankability ignores them (HD-01); NAV sees only
  indirect task, rework and withholding effects.
- **Impact.** Profitability from delegation calibration is not established.

## Re-audit guard status

- **D-01:** still open (HD-01).
- **D-02/D-03:** not named in current source notes; re-derived findings are
  HD-02..HD-11. No resolved item is re-reported as open.
- **Stale lead:** the prompt's note that `resolveNightEmergency` has no Night
  caller is outdated - `labor-system.ts:570` now calls it. Its settlement gaps
  are audited under the seasonal-hiring prompt (SH-03/SH-04), not re-reported
  here as a delegation finding.
