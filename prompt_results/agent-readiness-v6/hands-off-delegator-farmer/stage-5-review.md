# Stage 5: review

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Review/recovery tools are registered | `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task` | registered in labor/delegation registries | task/worker seams updated | Night review | task state | notices | n/a | delegation.ts#verifyTask, #reinstructTask | source-verified |
| Terminal-task guards and manager-only review | `verify_task` | status guards | guarded mutation | n/a | task seam | rejection codes | n/a | delegation.ts | source-verified |
| Instruction re-scoring and rolling performance | `reinstruct_task` | `gradeTaskWork`/`reliabilityScoreFor` live | performance updated | n/a | worker seam | n/a | n/a | task-assignments.ts | source-verified |
| Reviews do not reach rankability | n/a | conduct-only via `verificationProfile` | n/a | n/a | n/a | n/a | no ranking effect | conduct.ts, rankability.ts | source-verified |

## Complete source trace

The review loop is live: `verifyTask`, blocker/clarification/refuse and `reinstructTask` close or recover tasks with terminal-state guards, manager-only authority, instruction re-scoring and rolling performance updates. Distinct reliability/performance/delegation-quality metrics persist. The review outcomes surface only as conduct fields (D-01), so they do not exclude the attempt from ranking or change cash.

## Stage findings

- D-01: delegated reviews are conduct-only, not scoring telemetry.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
