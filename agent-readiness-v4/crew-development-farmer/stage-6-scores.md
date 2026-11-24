# Stage 6 — Scores (v4)

**Works and fixed.** The three score fields remain deliberately separate: work quality rolls nightly (`engine/worker-performance.ts`), attendance reliability now rolls from actual duty completions (`engine/task-assignments.ts:437-472`, CD-2), and review discipline distinguishes manager from auto review (`delegationQuality`, `tests/unit/engine/v3-owned-fixes.test.ts:379-400`). Late pay lowers `jobSatisfaction` and the Night quit draw uses `resignationRisk` (CD-9).

**Still open (CD-6).** Specialty and reliability are missing from `CrewReadinessObservation` (`engine/observe.ts:266-282`) and `get_worker_performance`. Source-verified, runtime not re-probed.
