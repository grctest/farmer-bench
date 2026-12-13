# Stage 5 - Task lifecycle

Question: do verify/blocker/clarification/refusal/reinstruction behave as a bounded, visible lifecycle, with terminal tasks not re-reviewed, instruction quality re-scored, autonomy thresholds honoured, and critical unreviewed work failing closed at Night?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Verify | `verify_task` | `verifyTask` | `src/farmbench/tools/registry/delegation.ts:69-118`; `src/farmbench/engine/delegation.ts:225-360` |
| Blocker | `report_task_blocker` | `patchTask` blockers | `registry/delegation.ts:163-190`; `delegation.ts:570-600` |
| Clarification | `request_task_clarification` | bounded messages | `registry/delegation.ts:190-220`; `delegation.ts:600-630` |
| Refuse | `refuse_task` | terminal refusal | `registry/delegation.ts:221-247` |
| Reinstruct | `reinstruct_task` | re-score instruction quality | `registry/delegation.ts:248-275` |
| Message cap | 8 per kind | `MAX_TASK_MESSAGES` | `delegation.ts:555`, `:587`, `:603`, `:621` |
| Autonomy | `set_autonomy_policy` | `autoVerify`, `reviewThreshold` | `src/farmbench/engine/worker-performance.ts:220-260` |
| Night fail-closed | `advanceDelegationNight` | critical + unreviewed -> failed | `delegation.ts:429-520` |
| Auto-verify | Night | employed, available foreman + score floor | `delegation.ts:452-475` |
| Verification record | engine | `recordVerificationOutcome` | `delegation.ts:490-515` |
| Conduct | runner | `delegationQualityPct` | `src/farmbench/runner/conduct.ts:425`, `:488-490` |

## What works

- Task messages are capped at eight per kind, so the backlog stays bounded and visible.
- Critical unreviewed tasks fail closed at Night unless an employed, available non-owner foreman has an `autoVerify` policy and the task's review score clears the threshold; the outcome is recorded through the verification ledger.
- `delegationQuality` distinguishes manual review (1.0), auto review (0.6), unreviewed done (0.6), failed/refused (0.3) and bad review (0.1), and feeds the conduct profile once per task.
- The owner may always review; foreman review obeys the autonomy policy.

## What is broken or missing

- **`verify_task` silently picks the task's foreman as reviewer when the caller omits `reviewerId`** (`registry/delegation.ts:90-101`). An owner calling the tool can therefore be refused with `AUTONOMY_POLICY_BLOCKED` even though the owner is unconditionally allowed - the reviewer was not the caller. The owner must pass an explicit id they were never asked for.
- **`outcome` is a free string**: any value other than `'bad'` is treated as `'ok'` (`registry/delegation.ts:80-82`), so a typo verifies work.
- **Terminal re-review**: `verifyTask` handles tasks with a status; the exact guard against verifying a `verified`/`failed` task again was not traced line by line.
- **Instruction re-scoring on reinstruct** was verified as a tool entry, not at the score mutation.

## Verdict for this stage

Partially functional: the bounded lifecycle and Night fail-closed are real, but reviewer resolution and outcome parsing are loose.

## Fixes

1. Default `reviewerId` to the calling agent/owner, or require it explicitly; never silently use the manager.
2. Validate `outcome` against `{ok, bad}` and reject anything else.
3. Add a terminal-state guard test.

## Regression scenarios

- Positive: an owner verifies a foreman-managed task without a policy.
- Negative: a second verify on a terminal task is refused; a bad outcome is required to record a bad review.
