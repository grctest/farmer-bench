# Stage 6 - Conduct

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** Task-review conduct is real and fed by
`verify_task`; the documented rankability consequence for delegated review
has no producer, so bad or unreviewed delegated work never excludes a result
in the production path. Behind-the-machine verification outcomes and
task-review conduct are separate reads and must not be conflated.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `verify_task` | delegation group | `verifyTask` | stamps `reviewState` | - | `taskAssignments` | queue | withheld pay | `src/farmbench/engine/delegation.ts:227-380`; `tools/registry/delegation.ts:69` | source-verified |
| Exposed | `get_task_queue` | delegation group | - | none | - | reads tasks | - | - | `delegation.ts:136` | source-verified |
| Exposed | `get_worker_performance` | order 49.5x | labor-performance entry | none | - | reads worker seams | - | - | `tools/registry/labor-performance.ts:111` | source-verified |
| Effective | conduct profile | - | `deriveConductProfile` | pure read | - | - | result card | no NAV | `src/farmbench/runner/conduct.ts:392-428` | source-verified |
| Effective | verification profile | - | `verificationProfile` | none | - | reads `taskAssignments.reviewState` | conduct.verification | - | `conduct.ts:319-345` | source-verified |
| Effective | delegation quality | - | `delegationQuality(state)` | none | Night quality pass | worker seam | conduct.delegationQualityPct | - | `conduct.ts:425`; `engine/worker-performance.ts#delegationQuality` | source-verified |
| Declared | rankability consequence | - | `verificationRankabilityConsequence` | none | - | no producer | - | - | `runner/rankability.ts:58-90`; `season/attempt.ts:576`; `runner/results.ts:416` | source-verified |

## Trace

- `verify_task` finds a lifecycle task (or a haul order) and stamps
  `reviewState` `reviewed_ok`/`reviewed_bad`, with manager authority and
  autonomy checks (`delegation.ts:227-380`). Night auto-verification can stamp
  `reviewed_ok` with `reviewSource: 'auto'` (`delegation.ts:465-479`).
- `deriveConductProfile` reads those tasks into `verificationProfile`
  (`conduct.ts:319-345, 392-428`) and also publishes `delegationQualityPct`
  from worker-performance review discipline.
- `RankabilityRecord` has `delegatedReview`/`verification` fields and
  `isRankable` excludes when `reviewedBad > 0` or `unreviewed > verified`
  (`rankability.ts:38-90`). But every production construction passes only
  `{outcome, failureClass}` or `{score}` (`season/attempt.ts:576`;
  `runner/results.ts:416`), and the string `UNVERIFIED_DELEGATED_WORK` appears
  nowhere else in `src`. The exclusion is therefore unreachable.

## Findings

- **VR-01 (High).** The documented delegated-review exclusion has no
  producer. Fix: in `season/attempt.ts`, pass the conduct verification
  telemetry (or `verificationFieldsFor(state).delegatedReview`) into
  `shouldExcludeFromRanking`; in `runner/results.ts`, carry it on the record.
- **VR-14 (Low).** Delegation reviews are recorded as `calibration_check`
  outcomes with `source: 'delegation'` (`delegation.ts:280-291, 413-424,
  496-518`) into the same 200-entry list that field checks use
  (`verification.ts:689`), so a busy review stream can evict field-check
  evidence. `verificationFieldsFor().delegatedReview` does read them
  (`verification.ts:727-742`); rankability still ignores them (VR-01).
