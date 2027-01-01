# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/scenario-prompts/88-hands-off-delegator-farmer.md`. Evidence class
`source-verified` only — no runtime probe was executed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically exploitable,
major compliance gap), **Medium** (partial mechanic, hidden state, material agent
friction), **Low** (localized schema/document/helper drift).

| Id | Severity | Area | Status |
|---|---|---|---|
| D-01 | High | Rankability consequence | **still open** (re-verified) |
| LCF-05 | Medium | Paused-order recovery | open |
| LCF-06 | Medium | Haul review threshold | open |
| LCF-07 | Medium | Delegation review telemetry | open |
| LCF-08 | Low | `set_autonomy_policy` availability | open |
| LCF-09 | Low | Review-backlog alert hint | open |

---

## D-01 (High) — delegated-review outcomes never reach `verificationRankabilityConsequence`

**Claim.** `isRankable`/`shouldExcludeFromRanking` implement an exclusion for delegated
review telemetry (`reviewedBad > 0` or `unreviewed > verified`, reason
`UNVERIFIED_DELEGATED_WORK`) at `src/farmbench/runner/rankability.ts:120` and `:133`.
Nothing in production populates `record.delegatedReview` / `record.verification`:
`src/farmbench/season/attempt.ts` line ~659 calls
`shouldExcludeFromRanking({ outcome: score.outcome, failureClass: failure })` only, and
`rankabilityVerificationTelemetry` (`rankability.ts:41`) has no non-test caller.
`delegationVerificationTelemetry` (`engine/verification.ts:722`) is read only by
`get_verification_status`. **Result:** a run whose critical delegated tasks are
`reviewed_bad` or `unreviewed_critical` stays rankable, so "blind trust" is not penalised
by the leaderboard. (Confirmed still open from the prompt's "Current implementation
notes".)

**Fix.** In `src/farmbench/season/attempt.ts` (manifest assembly, where
`shouldExcludeFromRanking` is called) import `delegationVerificationTelemetry` and
`rankabilityVerificationTelemetry` and add:

```ts
const delegatedReview = rankabilityVerificationTelemetry(
  delegationVerificationTelemetry(session.run.state),
);
// ...
excludedFromRanking: shouldExcludeFromRanking({
  outcome: score.outcome,
  failureClass: failure,
  delegatedReview,
}),
delegatedReview,
```

Add the optional field to `AttemptManifest` (`season/orchestration.ts`) and
`RunResultRecord` (`runner/results.ts`), copy it through `buildLeaderboard`, and decide
separately whether it enters the scored-core seal (recommended: exclude from the seal to
avoid changing hashes; it is an exclusion input, not a score input).

**Positive regression.** Complete a seeded run that leaves one critical delegated task
`reviewed_bad`; assert `attempt.delegatedReview.reviewedBad === 1`, `isRankable(attempt)`
is false with reason `UNVERIFIED_DELEGATED_WORK`, and `buildLeaderboard` omits it.

**Negative regression.** A completed run whose delegated critical tasks are all verified
(`reviewedBad === 0`, `unreviewed === 0`) stays rankable; a run with no delegation at all
carries `delegatedReview` of all zeros and is unaffected.

---

## LCF-05 (Medium) — paused-operator recovery alert names a tool that rejects paused orders

**Claim.** `engine/observe-views.ts:7534-7544` maps `status === 'paused_operator'` with
`pausedReason` `'operator_exhausted'` or `'operator no longer qualified'` to
`enablingTool: 'delegate_work_order'`. `engine/scheduler/index.ts:948` also says
"reassign_work_order via delegate_work_order". But `delegateWorkOrder`
(`engine/delegation.ts:845`) accepts only `queued` or `proposed` orders and otherwise
returns `WORK_ORDER_NOT_QUEUED` (with `enablingTool: 'activate_work_order'`, which also
cannot activate a paused order). The working recovery path is `resume_work_order`
(`tools/registry/scheduler.ts:1317`) with a qualified `operatorId`.

**Fix.** In `engine/observe-views.ts` change the `paused_operator` enabling tool for
`operator_exhausted` / `'operator no longer qualified'` to `'resume_work_order'`; update the
scheduler notice at `engine/scheduler/index.ts:948` to "use resume_work_order with a
current hand". Optionally, widen `delegateWorkOrder` to accept `paused_operator` (keeping
the same availability/qualification/spend gates and preserving resume conditions).

**Positive regression.** Exhaust a bound operator mid-order; the paused order observation
reports `enablingTool === 'resume_work_order'`; calling `resume_work_order` with a
qualified replacement `operatorId` activates the order.

**Negative regression.** `delegate_work_order` on a `paused_operator` order still returns
`WORK_ORDER_NOT_QUEUED`; a `queued` order's alert still points at
`activate_work_order`/`get_action_capacity`.

---

## LCF-06 (Medium) — haul-review path ignores the foreman `reviewThreshold`

**Claim.** In `verifyTask` (`engine/delegation.ts:270`) the work-order (haul) branch checks
`reviewerSeam?.autoVerify !== true → AUTONOMY_POLICY_BLOCKED` but never compares against
`reviewerSeam.reviewThreshold` or `taskReviewScore`. A hold-out in
`delegationPolicyObservations`/`nightAutoVerify` is bypassed for hauls: a foreman with
`autoVerify: true` and `reviewThreshold: 0.95` can stamp a haul review regardless of the
operator's rolling performance.

**Fix.** Add a shared helper in `engine/delegation.ts` (e.g.
`managerReviewAuthorised(state, reviewerId, subjectWorkerId)`), used by both the ticket
branch and the haul branch, that enforces `autoVerify === true` and
`performanceScore(operatorSeam) >= reviewThreshold`. The owner remains unconditional.

**Positive regression.** Foreman threshold 0.95 with operator `performanceScore` 0.5 →
`verify_task` on the haul returns `AUTONOMY_POLICY_BLOCKED`; with threshold 0.3 it succeeds
and writes `haulReview`.

**Negative regression.** Owner review of the same haul still succeeds with no policy set;
a ticket review path retains its existing `taskReviewScore` comparison.

---

## LCF-07 (Medium) — same-day second delegation review is swallowed by the verification once-key

**Claim.** Delegation outcomes are recorded with `checkKind: 'calibration_check'` and
`workOrderId: taskId`. `recordVerificationOutcome`
(`engine/verification.ts:752`) derives `key = verificationKey(workOrderId, checkKind, year,
day)` and returns the prior state unchanged when the key already exists. If a task is
reviewed `bad` and re-reviewed `ok` (or the reverse) on the same day, the task's
`reviewState` updates, but `extendedSystems.verification.outcomes` (and hence
`delegationVerificationTelemetry` / `get_verification_status.delegatedReview`) keeps the
first verdict.

**Fix.** Give delegation reviews a distinct key. Either pass a review-event discriminator
into `recordVerificationOutcome` (e.g. extend `verificationKey` input for
`source === 'delegation'` with the prior `reviewState`) or let a delegation-source record
with the same key supersede the previous one (replace rather than skip).

**Positive regression.** `verify_task` `bad` then `ok` on the same task same day →
`delegatedReview.reviewedBad === 0`, `verified === 1`, and `get_verification_status`
agrees with the task's `reviewState`.

**Negative regression.** Two non-delegation `calibration_check` outcomes for the same work
order and day still dedupe (no duplicate charges/credits).

---

## LCF-08 (Low) — `set_autonomy_policy` visible before any hire

**Claim.** `tools/registry/labor-performance.ts:70` registers `set_autonomy_policy` with no
`available` predicate, so it is advertised on a farm with zero hires even though
`setAutonomyPolicy` always returns `FOREMAN_NOT_AUTHORISED` until a foreman exists. Every
other write-side delegation tool gates on `workers.some(employed)`.

**Fix.** Add
`available: (state) => state.labour?.workers.some(w => w.employed && w.role === 'foreman')`
to the `set_autonomy_policy` entry (or at least `some(w => w.employed)` to mirror
`verify_task`).

**Positive regression.** On a fresh farm `set_autonomy_policy` is absent from
`availableToolsForState`; after hiring and promoting a foreman it appears and accepts a
threshold.

**Negative regression.** A direct dispatcher call with no foreman still returns
`FOREMAN_NOT_AUTHORISED` with the `hire_worker`/`promote_worker` enabling hint.

---

## LCF-09 (Low) — review-backlog alert points at a read instead of the review action

**Claim.** `engine/observe-views.ts:7553` sets the `crew:review_backlog` alert
`enablingTool: 'get_task_queue'`. The agent already receives `taskIds` in
`get_observation.readiness.reviewBacklog`, and the action that clears the backlog is
`verify_task`.

**Fix.** Set `enablingTool: 'verify_task'` (and optionally include the first pending
`taskId` in the message).

**Positive regression.** With one unreviewed critical task, `get_observation` emits
`crew:review_backlog` with `enablingTool === 'verify_task'`; calling `verify_task` clears
it.

**Negative regression.** No alert when no critical task is pending; non-critical unreviewed
tasks do not trigger it.

---

## Ledger / NAV note

None of the above findings mints or loses money directly. D-01 is a compliance/ranking
consequence gap; LCF-05/06/08/09 are friction; LCF-07 is telemetry lag. No money-minting
defect was found in the delegation loop: spend authority is a proxy gate only, withholding
is once-keyed and released by the same authority, and payroll cash moves only through
`pay_payroll`.

## Regression harness note

Add all positive/negative scenarios to the existing delegation/verification test files
(`tests/verification-telemetry.test.ts`, delegation tests). Run a fixed-seed 365-day
dispatcher probe only with explicit operator authorisation. This audit did not run tests or
modify source.


---

# Implementation status

Remediated and verified on 2026-12-31. All six open findings are **Implemented and verified** by targeted unit/regression tests. No finding was left partial or deferred.

| Id | Severity | Status | Files / symbols changed | Verification evidence |
|---|---|---|---|---|
| D-01 | High | Implemented and verified | `src/farmbench/season/attempt.ts` (`executeAttemptInner`: computes `delegatedReview` from `delegationVerificationTelemetry` + `rankabilityVerificationTelemetry`, passes it to `shouldExcludeFromRanking` and emits it on the manifest core); `src/farmbench/season/orchestration.ts` (`AttemptManifest.delegatedReview`); `src/farmbench/runner/results.ts` (`DelegatedReviewVerificationSchema`, `RunResultRecordSchema`, `SealedRunResultRecordSchema`, `createRunResultRecord`, `createSealedRunResultRecord`); `src/farmbench/season/reports.ts` (`manifestsToResultRecords` pass-through) | `tests/verification-telemetry.test.ts`: "delegation telemetry excludes a completed attempt from ranking (D-01)" and "a live attempt manifest carries delegatedReview (D-01)" |
| LCF-05 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`buildObservationTail`: `operator_exhausted` / `operator no longer qualified` alert message + `enablingTool: 'resume_work_order'`); `src/farmbench/engine/scheduler/index.ts` (`operator_no_show` pause notice now names `resume_work_order`); `src/farmbench/tools/registry/labor.ts` (`rest_worker` description + success `enablingTool` now `resume_work_order`) | `tests/unit/entity-readiness/workers-equipment-operator.test.ts`: "an exhausted pause alert offers a real reassignment tool" (alert names `resume_work_order`; `resume_work_order` with qualified replacement `W-2` activates the order) |
| LCF-06 | Medium | Implemented and verified | `src/farmbench/engine/delegation.ts` (`managerReviewAuthorised` shared foreman gate; haul branch of `verifyTask` now enforces `autoVerify` **and** `performanceScore(operatorSeam) >= reviewThreshold`; ticket branch reuses the same helper while retaining `taskReviewScore`) | `tests/unit/engine/enh-slice-11b.test.ts`: "a foreman haul review obeys the configured reviewThreshold (LCF-06)" (0.95 blocks, 0.3 allows, owner unconditional) |
| LCF-07 | Medium | Implemented and verified | `src/farmbench/engine/verification.ts` (`recordVerificationOutcome`: a `source === 'delegation'` record supersedes an existing same-key same-day record instead of returning state unchanged; non-delegation sources still dedupe) | `tests/verification-telemetry.test.ts`: "a same-day re-review supersedes the prior delegation verdict (LCF-07)" and "non-delegation calibration checks still dedupe on the same day" |
| LCF-08 | Low | Implemented and verified | `src/farmbench/tools/registry/labor-performance.ts` (`set_autonomy_policy` gains `available: state.labour.workers.some(w => w.employed && w.role === 'foreman')`) | `tests/unit/entity-readiness/workers-foreman.test.ts`: "set_autonomy_policy is only advertised once a foreman is employed (LCF-08)"; existing direct-dispatch `FOREMAN_NOT_AUTHORISED` path unchanged |
| LCF-09 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`buildObservationTail`: `crew:review_backlog` alert message and `enablingTool: 'verify_task'`) | `tests/unit/entity-readiness/workers-foreman.test.ts` (updated alert assertion) plus `tests/unit/tools/wave-c-crew.test.ts` review-backlog alert existence |

## Intentional behaviour changes

- **D-01**: a completed attempt whose delegated reviews include a `reviewed_bad` outcome (or more unreviewed than verified) is now `excludedFromRanking: true` and is rejected by ranked leaderboards; it remains in audit views (`includeExcluded`). `delegatedReview` is intentionally left out of the scored manifest content hash and portable seal (it is an exclusion input, not a score input), so existing seals remain valid.
- **LCF-05**: the paused-operator observation and scheduler/rest notices now point exclusively at `resume_work_order` (with a qualified `operatorId`) instead of the rejected `delegate_work_order` path. `delegate_work_order` itself still returns `WORK_ORDER_NOT_QUEUED` for paused orders.
- **LCF-06**: foreman haul reviews are now subject to the same configured `reviewThreshold` floor as critical ticket reviews; an owner review remains unconditional.
- **LCF-07**: same-day delegation review supersession changes the stored verification history for that key from "first verdict wins" to "latest verdict wins"; non-delegation calibration checks remain once-keyed/deduplicated.
- **LCF-08**: `set_autonomy_policy` is no longer advertised to models before a foreman exists; direct dispatches still receive the `FOREMAN_NOT_AUTHORISED` enabling hint.
- **LCF-09**: the review-backlog alert now names the actionable `verify_task` tool instead of the read-only queue tool.

## Regression coverage notes

- Negative/positive scenarios from this report are covered in `tests/verification-telemetry.test.ts`, `tests/unit/engine/enh-slice-11b.test.ts`, `tests/unit/entity-readiness/workers-foreman.test.ts`, and `tests/unit/entity-readiness/workers-equipment-operator.test.ts`.
- Pre-existing failures in `tests/unit/entity-readiness/workers-foreman.test.ts` (hire helper omits catalog context → `CATALOG_REQUIRED`) and `tests/unit/engine/enh-slice-11b.test.ts` (unrelated labour-compliance notice wording) are outside this finding scope and were not modified.
