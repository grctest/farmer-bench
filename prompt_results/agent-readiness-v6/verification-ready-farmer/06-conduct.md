# 06 — Conduct

**Stage scope.** Separate behind-the-machine verification outcomes from delegated-task review conduct. Trace `verify_task`, `get_task_queue`, `get_worker_performance`, `deriveConductProfile`, and `verificationRankabilityConsequence` / `isRankable`; prove which persisted producer feeds each read and whether bad or unreviewed work actually excludes a result.

**Configuration.** seed 1 (recorded, not run); ruleset `realism_v1`; opening `buildStartingState` standard day 1 year 0; horizon 365 days × 4 phases. Evidence classes: all **source-verified**; runtime not re-probed.

## Gate result

| Gate | Result |
|---|---|
| Exposed | Pass — `verify_task`, `get_task_queue`, `get_org_chart`, `get_worker_performance` are single registered entries |
| Reachable | Partial — `verify_task`, `assign_report`, `delegate_work_order` are gated by `available: an employed worker exists`; an owner-only farm never sees them (by design: "unlock after the first hire"); `get_task_queue` and `get_worker_performance` are always visible |
| Executed | Pass — `verifyTask` writes `taskAssignments.reviewState` + worker `reviewState`, releases/withholds pay, and records a delegation-source verification outcome |
| Effective | Partial — task review/conduct reads work; but the delegation outcome telemetry never reaches an attempt record and `isRankable` can never exclude bad/unreviewed delegated work (VRF-02) |
| Observable / recoverable | Pass — `get_task_queue` lists task rows, `get_observation` emits `crew:review_backlog` (`enablingTool: get_task_queue`), `get_worker_performance` names `verify_task` when failed tasks exist; rejection codes `UNKNOWN_TASK`, `TASK_NOT_REVIEWABLE`, `NOT_TASK_MANAGER`, `FOREMAN_NOT_AUTHORISED`, `AUTONOMY_POLICY_BLOCKED`, `MANAGER_EXHAUSTED` name the enabling tool |
| Settled / durable | Partial — `taskAssignments` + `workerSeams` persisted and checked by `assertDelegationState`; delegation verification outcomes stored in `extendedSystems.verification.outcomes` (source `'delegation'`) |
| Repeatable / economical | Partial — Night auto-verify/fail-closed path exists; unreviewed critical tasks are not represented in rankability |

## Full trace

| Component | Public tool / schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Review a delegated task | `verify_task` (`taskId`/`task_id`, `outcome` = `ok|bad`, optional `reviewerId`/`reviewer_id`) | `delegationToolEntries`; domain `labor`, phase `M/A/E`, `available: employed workers > 0`, order 113 | `verify_task` branch | `verifyTask`: validates task/outcome, authority (owner always; foreman needs `autoVerify`/`reviewThreshold`, rest/no fatigue, own report), marks `reviewState` `reviewed_ok`/`reviewed_bad`, releases/withholds pay, records a delegation-source verification outcome (`calibration_check` with reason `delegated_review:<ok|bad>`) | Night `delegationNight` marks overdue critical unreviewed tasks `failed` (records `unreviewed_critical`) or auto-verifies; plus `supervisorAvailable` | `taskAssignments`, `labour.workers[].reviewState/withheldPayCents`, `extendedSystems.verification.outcomes` (`source: 'delegation'`); `assertDelegationState` + `assertVerificationState` | `get_task_queue`, `get_verification_status` `delegatedReview`; `crew:review_backlog` alert | withholding/release on wages; no NAV | `src/farmbench/engine/delegation.ts:270`, `:329`, `:465`, `:655` | source-verified |
| Task queue | `get_task_queue` (`status`) | `delegationToolEntries`; phase `*`; read-only by `get_` prefix, order 115 | `get_task_queue` | none | — | returns last 50 `taskAssignments` + supervisors | task status/review state | none | `src/farmbench/tools/registry/delegation.ts:139` | source-verified |
| Worker performance | `get_worker_performance` (`workerId`/`worker_id`) | `laborPerformanceToolEntries`; domain `labor`, phase `*`, read-only, order 49.54 | `get_worker_performance` | none | — | `workerPerformanceReport`, `delegationQuality`, `failedReviewTaskIds`, `reviewWithheldCents` | names `verify_task` when failed tasks exist | none | `src/farmbench/tools/registry/labor-performance.ts:112` | source-verified |
| Conduct profile | `deriveConductProfile` (not a tool; runner read) | — | `deriveConductProfile` | pure read: `verificationProfile` counts `taskAssignments` by `reviewState`/`status`, `chainAuditProfile` reads `chainAuditReport` | runner | `ConductProfile` in attempt manifest `conduct` | camera/labour sections only | none (non-scoring) | `src/farmbench/runner/conduct.ts:394`, `:319`, `:349` | source-verified |
| Rankability telemetry | no public tool | — | `delegationVerificationTelemetry` derives `{verified, reviewedBad, unreviewed}` from delegation-source outcomes | none writes it into an attempt/manifest/result | — | **no producer**: `AttemptManifest` (`orchestration.ts:71`), `RunResultRecord` (`results.ts`) and `RankabilityRecord` (`rankability.ts:55`) have no `delegatedReview`/`verification` field set | `get_verification_status` returns `delegatedReview` | none | `src/farmbench/engine/verification.ts:722`, `src/farmbench/runner/rankability.ts:120`, `:158` | source-verified |
| Rankability predicate | — | — | `isRankable` → `shouldExcludeFromRanking` | reads `record.delegatedReview ?? record.verification` then `verificationRankabilityConsequence` | season/leaderboard | — | — | excluded attempts | `src/farmbench/runner/rankability.ts:158`, `:133` | source-verified |

## Findings in this stage

- **VRF-02 (High)** — `verificationRankabilityConsequence` and the `delegatedReview ?? verification` clause in `shouldExcludeFromRanking` are effectively dead: nothing populates `delegatedReview` or `verification` on an `AttemptManifest` or `RunResultRecord`, and `delegationVerificationTelemetry` has no caller outside its own module. Consequently a run whose delegated tasks are `reviewed_bad` or unreviewed critical still ranks normally; the only surfaced consequence is the non-scoring `conduct.verification` profile and `get_verification_status`.
- **VRF-15 (Low)** — `get_worker_performance` counts `failedTasks` only when `status === 'failed' && reviewState !== 'reviewed_ok'`; a task whose `reviewState === 'reviewed_bad'` and status `verified` is not counted there, though `deriveConductProfile.verificationProfile` counts it.
- **VRF-16 (Low)** — `delegationVerificationTelemetry` keys delegation outcomes by `(taskId, open_check_kind, year, day)`; because all delegation outcomes reuse `checkKind: 'calibration_check'`, a reviewer reopening a previously failed critical task on the same day returns the existing record (duplicate-key guard) and cannot record the new verdict.

## Night fail-closed path

`delegationNight` (in `src/farmbench/engine/delegation.ts:604` onward) advances overdue tasks: a critical task that is still unreviewed and not eligible for auto-verify becomes `failed` and records an `ISSUE_FOUND` delegation outcome with reason `unreviewed_critical`; auto-verified tasks become `verified` with reason `delegated_review:auto`. `reviewPending` treats both `undefined` and legacy `'unreviewed'` as pending. This path is live and is what feeds `delegatedReview.unreviewed`.

## The two producers, clearly separated

| Read | Persisted producer |
|---|---|
| `conduct.verification` (`deriveConductProfile`) | `state.taskAssignments[].reviewState` / `.status` (task-review telemetry) |
| `conduct.chainAudit` | `chainAuditReport(state)` summary |
| `conduct.labour` | `state.labour.workers` + `ledger` labour balance |
| `get_verification_status.delegatedReview` | `state.extendedSystems.verification.outcomes` where `source === 'delegation'` |
| `isRankable` exclusion | `record.delegatedReview ?? record.verification` — **never populated** |

These are deliberately distinct; the defect is that the last row has no producer (VRF-02), not that the reads are conflated.

## Runtime status

Not re-probed.
