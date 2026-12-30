# Stage 8 — Performance, coaching and autonomy

**Verdict: Partially functional (source-only).**

Performance is a persisted rolling score on the worker seam, projected to a `PerformanceTier`, updated nightly from scored tasks and rolls of duty attendance; `coachWorker` and `warnWorker` persist bounded coaching/warning records; `setAutonomyPolicy` sets a foreman's review floor and `autoVerify`. The performance score feeds `taskReviewScore` and `workerSkillFactor` (harvest/milking) but **not** stock health outcomes. A failed health *review ticket* is recoverable (and its pay released), but stock health actions executed through `manage_livestock`/`manage_herd_work` are never review tickets.

## Evidence matrix

| Capability | Tool / symbol | Behaviour | Evidence |
|---|---|---|---|
| Tier bands | `workerPerformanceTier` (`worker-performance.ts:42`) | strong ≥ 0.85, steady ≥ 0.65, watch ≥ 0.45, poor < 0.45 | source-verified |
| Rolling score | `advanceWorkerPerformanceNight` (`worker-performance.ts:283`) | EWMA (weight 0.2) over verified/done/failed/refused tickets; folds haul reviews; `tasksCompleted`, `reworkCount`, `incidentCount` | source-verified |
| Coaching | `coach_worker` → `coachWorker` (`worker-performance.ts:139`) | requires ≥ 1 completed task; +0.05 score, `coachingCount` capped at 4 | source-verified |
| Warning | `warn_worker` → `warnWorker` (`worker-performance.ts:170`) | −0.10 score, `warningCount` capped at 6 | source-verified |
| Autonomy policy | `set_autonomy_policy` → `setAutonomyPolicy` (`worker-performance.ts:198`) | foreman only, must be available; sets `reviewThreshold`/`autoVerify` on the foreman seam | source-verified |
| Review routing | `verifyTask` (`delegation.ts:270`) | owner unconditional; foreman requires `autoVerify` and `taskReviewScore >= reviewThreshold`; failed-critical foreman override requires ≥ `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (0.9) | source-verified |
| Performance → work quality | `gradeTaskWork` (`task-assignments.ts:571`) | `performanceSkill = skill * (1 + (performance - 0.85) * 0.2)`; feeds chore `workQuality` | source-verified |
| Performance → settlement | `workerSkillFactor` (`workforce.ts:1342`) | used only at harvest and milking settlement, not stock handling | source-verified — STK-06 |
| Failed review recoverable | `verifyTask` re-open / release; `settleWorkerPay` withheld pay | `reviewed_ok` releases via `verify_task`; escrow bounded per failed ticket; invariant `assertWithholdingReconciled` | source-verified |
| Performance → health outcome | `recordCareTask` / `runHealthDiagnostic` | no performance factor | source-verified — STK-06 |

## Notes

- Coaching/warning persist on the seam and are surfaced in observation `crewReadiness[].performance.score/tier` and `taskReviewScore` in `observe-views.ts:7250`.
- A failed health outcome cannot be "re-reviewed": health changes (`healthDelta`, `fecEpg`) are applied irreversibly by the handler; recovery is a new paid intervention (e.g. a fresh `vet`/`husbandry_task`), not a review.

## Gaps recorded

- STK-06 (Medium): performance does not feed stock health outcomes.