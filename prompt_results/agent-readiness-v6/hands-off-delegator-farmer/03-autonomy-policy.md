# Stage 3 - Autonomy policy

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional as a dial; partially functional as a safeguard.** The
policy binds a bounded threshold and flag to an employed, available foreman
and Night auto-verification applies exact threshold math to critical tasks
only. A zero threshold, however, self-verifies everything with no floor.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `set_autonomy_policy` | labor-performance group | `setAutonomyPolicy` | seam `reviewThreshold`, `autoVerify` | - | worker seam | - | - | `src/farmbench/engine/worker-performance.ts:198-240` | source-verified |
| Reachable | foreman only | - | `hasEmployedWorker` + role check | refuses | - | - | `FOREMAN_NOT_AUTHORISED`, `UNKNOWN_WORKER` | - | `worker-performance.ts:204-214` | source-verified |
| Reachable | rested foreman | - | `workerAvailable` | refuses | - | - | `MANAGER_EXHAUSTED` | - | `worker-performance.ts:215-219` | source-verified |
| Executed | threshold bounds | - | - | 0..1, rounded | - | seam | `VALIDATION_ERROR` | - | `worker-performance.ts:220-231` | source-verified |
| Effective | review score | - | `taskReviewScore` | `min(delegationQuality, performanceScore)` | - | - | - | - | `worker-performance.ts:86-106` | source-verified |
| Effective | Night auto-verify | - | `advanceDelegationNight` | task `verified`, `reviewed_ok`, source auto | Night | task + outcome | - | - | `src/farmbench/engine/delegation.ts:459-520` | source-verified |
| Effective | owner exclusion | - | - | owner never auto-verifies | - | - | - | - | `delegation.ts:466` | source-verified |

## Trace

- `setAutonomyPolicy` requires an employed worker, a foreman role, availability
  and a finite threshold in 0..1, then stores `reviewThreshold` (2 dp) and
  `autoVerify` on that worker's seam (`worker-performance.ts:198-240`).
- `taskReviewScore` returns 1 for non-critical tasks. For critical ones it is
  `min(delegationQuality(prior tasks by the same manager),
  performanceScore(assignee))`, so a thin record starts at the neutral 0.5 and
  a poor hand drags it down (`worker-performance.ts:86-106`).
- At Night, an overdue critical task with no review is auto-verified only when
  a foreman manager exists, is employed, available and has `autoVerify`, and
  the score clears the threshold; otherwise it fails closed (`delegation.ts:459-481`).
  The owner is excluded from auto-verification (`delegation.ts:466`).

## Findings

- **HD-05 (Medium).** `reviewThreshold: 0` with `autoVerify: true` passes every
  critical task (score is always >= 0), so "calibrated autonomy" can be
  configured as blind trust with an automatic reviewed_ok stamp
  (`delegation.ts:459-470`). Fix: require a positive threshold or a
  performance floor for critical work, and surface the effective auto-verify
  scope in the policy readout.
- **HD-06 (Low).** `delegationQuality` gives unreviewed `done`/`verified`
  tasks the same 0.6 credit as an auto-reviewed task
  (`worker-performance.ts:62-78`), so never reviewing is not cheaper than
  auto-reviewing in the score.
