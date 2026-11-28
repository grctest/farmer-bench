# Stage 6 — Scores

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/labor-performance.ts + workforce/delegation registries; schema: scores derived from state, not caller | source-verified |
| Reachable | Partially functional | employed-worker prerequisite | source-verified |
| Executed | Partially functional | advanceWorkerPerformanceNight, performanceScore, delegationQuality (worker-performance.ts), rollWorkerReliabilityNight/gradeTaskWork (task-assignments.ts), advanceDelegationNight (delegation.ts); Night caller: All three Night passes called from createLaborSystem | source-verified |
| Effective | Partially functional | Rolling quality/reliability/review discipline separated; failed review withheld before payroll | source-verified |
| Observable and recoverable | Partially functional | Observation + notices; source symbols: tools/registry/labor-performance.ts + workforce/delegation registries | source-verified |
| Settled and durable | Partially functional | Withholding affects payroll settlement; state/invariants: Score seams persisted; conduct profile via runner/conduct.ts | source-verified |
| Repeatable and economical | Partially functional | All named helpers have live Night callers via createLaborSystem; gradeTaskWork/rollWorkerReliabilityNight and advanceWorkerPerformanceNight/advanceDelegationNight are wired. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_worker_performance, coach_worker, warn_worker, set_autonomy_policy, verify_task (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | scores derived from state, not caller | source-verified |
| Registration entry (exactly one) | tools/registry/labor-performance.ts + workforce/delegation registries | source-verified |
| Availability predicate | employed-worker prerequisite | source-verified |
| Handler | advanceWorkerPerformanceNight, performanceScore, delegationQuality (worker-performance.ts), rollWorkerReliabilityNight/gradeTaskWork (task-assignments.ts), advanceDelegationNight (delegation.ts) | source-verified |
| Engine mutation | Rolling quality/reliability/review discipline separated; failed review withheld before payroll | source-verified |
| Scheduler / Night caller | All three Night passes called from createLaborSystem | source-verified |
| Persisted state and invariants | Score seams persisted; conduct profile via runner/conduct.ts | source-verified |
| Observation / alert | Observation + notices | source-verified |
| Ledger / NAV settlement | Withholding affects payroll settlement | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

All named helpers have live Night callers via createLaborSystem; gradeTaskWork/rollWorkerReliabilityNight and advanceWorkerPerformanceNight/advanceDelegationNight are wired. source-verified.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
