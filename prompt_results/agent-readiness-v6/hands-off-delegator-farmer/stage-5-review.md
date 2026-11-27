# Stage 5: review

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Review loop tools | verify_task, report_task_blocker, request_task_clarification, refuse_task, reinstruct_task | delegationToolEntries; terminal guard | `verifyTask`, `reinstructTask` on task seam | Night advance | task status/messages | review hints | withheld pay via failedReviewWithholdingCents | delegation.ts:221,531, labor.ts:249 | source-verified |
| Coach/warn bounds | coach_worker, warn_worker | labor-performance.ts | worker-performance bounded feedback | Night performance advance | worker seam | readout | n/a | worker-performance.ts | source-verified |
| Distinct metrics | get_worker_performance | `performanceScore`, `delegationQuality`, `reliabilityScoreFor` | Three separate writers | Night advance | worker seam | readout | conduct only | worker-performance.ts:52,61, task-assignments.ts:409 | source-verified |
| Rankability of review | isRankable | `verificationRankabilityConsequence` | Reads behind-machine verification only | ranking gate | n/a | exclusion reason | excludes attempt | rankability.ts:37,65 | source-verified |

## Complete source trace

Terminal tasks cannot be re-reviewed, `reinstructTask` applies only to non-terminal work, and `failedReviewWithholdingCents` is called by both the Night labour system and the performance readout. `verifyTask` is the sole writer of the failed-review withholding flag (`lat.md/machinery-labor.md:35`). The three performance metrics are deliberately separate, but none of the delegated review fields reach `rankability.ts` (D-01).

## Stage findings

- D-01: blind trust has no rankability consequence.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
