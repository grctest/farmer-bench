# Stage 4 — Crew development

**Verdict: fully functional.** Training, coaching, promotion, rolling performance, morale and resignation risk are persisted and observable.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `train_worker`, `coach_worker`, `promote_worker`, `get_worker_performance` | source-verified |
| Reachable | pass | employed worker; skill floor for specialty/promotion | source-verified |
| Executed | pass | `trainWorker` (`labour-management.ts`), `coachWorker`/`warnWorker` (`worker-performance.ts`), `advanceWorkerPerformanceNight` (270) | source-verified |
| Effective | pass | skill gains feed `workerSkillFactor` and task quality; `moraleBand`/`resignationRisk` (`crew-morale.ts`) drive the Night quit roll | source-verified |
| Observable | pass | score, tier, morale band, risk, reliability | source-verified |
| Settled/durable | pass | training cost posted; seams persist; one score update per task |

## Trace

- Engine: `trainWorker`, `promoteWorker`, `coachWorker`, `warnWorker`, `performanceScore` (`worker-performance.ts:53`), `advanceWorkerPerformanceNight` (270), `moraleBand`/`resignationRisk` (`crew-morale.ts`).
- Tools: `laborTrainingToolEntries`, `laborPerformanceToolEntries`.
- Persisted state: skill, specialty, role, performance seam, morale, fatigue.
- Ledger/NAV: training and wage costs.

## Notes

Skill and morale both have live effects: skill changes task quality/capacity, morale plus pay lateness plus fatigue change the quit risk.
