# Spray-hand stage 8 — Performance, coaching and autonomy

**Result: Partial.** Evidence: source-verified.

## Evidence matrix

| Requirement | Source | Class |
|---|---|---|
| Performance feeds a rolling score | `worker-performance.ts#advanceWorkerPerformanceNight`, `#performanceScore`; `task-assignments.ts#gradeTaskWork` work quality | source-verified |
| Reliability is separate from performance | `task-assignments.ts#reliabilityScoreFor` (attendance), `worker-performance.ts#performanceScore` (quality), `delegationQuality` (review discipline) — three published neutral bands | source-verified |
| Coaching/training measurably raise skill | `worker-performance.ts#coachWorker`/`#warnWorker`, `labour-management.ts#trainWorker`, `workforce.ts#attemptCertification` (+0.1) | source-verified |
| Worker executes within standing duty + work-order autonomy | `worker-performance.ts#setAutonomyPolicy` reviewThreshold/autoVerify consumed by `delegation.ts#advanceDelegationNight` | source-verified |
| Agent sees performance score and next enabling action | `get_worker_performance` (`labor-performance.ts#laborPerformanceToolEntries`), `observe.ts#CrewReadinessObservation.performance` | source-verified |
| High-skill vs low-skill differs in application quality and drift risk | **No spray settlement caller of `workerSkillFactor`** (`crop-operations.ts#applySprayWorkOrder` uses setup/scouting/drift/subLabel factors only; `crop-interventions.ts#applySprayDriftComplaints` uses geometry/risk only) | source-verified — **SPRAY-02** |

## Trace

Completed tasks → `advanceWorkerPerformanceNight` → worker seam performance → `get_worker_performance`/`observe.readiness.crew.performance`; coaching/autonomy tools move the score and gate auto-verification. Residual gap: skill changes exam pass probability and the specialty floor but not the physical quality or drift outcome of a spray pass, contrary to the prompt's stage-8 requirement.
