# Stage 6: conduct

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Behind-machine outcomes | verify_field | `verificationFieldsFor` | `recordVerificationOutcome` writer | scheduler | `extendedSystems.verification` | get_verification_status | NAV via clean audit credit | verification.ts:781,728, scoring.ts | source-verified |
| Delegated-task review conduct | verify_task, report_task_blocker | delegation.ts tools | `verifyTask`, `taskReviewScore` on task/worker seams | Night `advanceDelegationNight` | task + worker performance | get_worker_performance | no direct NAV/score | delegation.ts:221, worker-performance.ts:85 | source-verified |
| Rankability consequence | isRankable | `verificationRankabilityConsequence` from verification telemetry only | Reads `reviewedBad`/`unreviewed`/`verified` | ranking gates | n/a | exclusion reason | excludes attempt | rankability.ts:37,65 | source-verified |
| Distinct metrics | get_worker_performance | performanceScore, delegationQuality, reliabilityScoreFor are three fields | Writers in worker-performance.ts/task-assignments.ts | Night advance | worker seam | readout | conduct only | worker-performance.ts:52,61 | source-verified |

## Complete source trace

The prompt asks which persisted producer feeds each read. `verify_field` writes `extendedSystems.verification.outcomes` (verification.ts:728) which is the only input `verificationRankabilityConsequence` consults; `verify_task` and its score writers update task/worker seams and feed `deriveConductProfile` as conduct telemetry only. `lat.md/machinery-labor.md` publishes the three distinct metrics (reliability, rolling quality, delegation quality), so bad or unreviewed delegated work is visible but does not exclude a result (V-02).

## Stage findings

- V-02: conduct telemetry and rankability telemetry are separate producers.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
