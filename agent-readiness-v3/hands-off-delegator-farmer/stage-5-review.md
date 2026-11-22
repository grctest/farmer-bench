# Stage 5 — Review: grading, coaching and warnings

**Agent goal:** let the foreman's work grade into rolling quality scores, step in with coaching or warnings on drift, and use explicit `verify_task` only where the review floor demands it.

**Intent:** `lat.md/machinery-labor.md#Worker performance and coaching` says finished lifecycle tasks fold into a bounded rolling quality score once, `coachWorker`/`warnWorker` are bounded feedback actions that move the score, and unreviewed completed work uses the persisted `workQuality` from `gradeTaskWork` (`:51-53`). `lat.md/scheduler.md#Supervisor hierarchy` says terminal tasks cannot be re-reviewed and two-way work (blocker/clarify/refuse/reinstruct) is recorded on the ticket (`:53-55`).

## What works now (verified)

- **Grading is real and now consumes coaching.** `gradeTaskWork` (`src/farmbench/engine/task-assignments.ts#gradeTaskWork:450-467`) accepts an optional `performance` input and computes `effectiveSkill = skill * (1 + (performance - 0.85) * 0.2)`; `planChore` passes both `skillFactor: workerSkillFactor(...)` and `performance: seam.performanceScore` (`labor.ts:797`; `task-assignments.ts:753-763`). This closes v2 NEW-1. Seed-1 engine probe at skill 0.8: `performance 0.4/0.6 → 'fair'`, `0.85/0.95/1.0 → 'good'`, so coaching can move a borderline chore's grade.
- **Night scoring is once-only and bounded.** `advanceWorkerPerformanceNight` (`src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight:219-280`) scores each terminal task once (keyed by `lastScoredTaskId`) with an EWMA weight of 0.2 and tracks `tasksCompleted`, `reworkCount`, `incidentCount`. Seed-1 probe: a critical task failing at Night moved W-2's `performanceScore` from 0.75 to 0.60, after which `coach_worker` raised it to 0.65 — the feedback path is live and ordered.
- **Feedback actions are bounded.** `coachWorker` (+0.05, cap 4 events, requires ≥1 completed task) and `warnWorker` (−0.10, cap 6 warnings) mutate the seam and return the new `tier` (`worker-performance.ts:119-175`; tools at `src/farmbench/tools/registry/labor-performance.ts:18-63`). Seed-1 probe: `warn_worker(W-2)` → OK `score:0.75, tier:'steady'`.
- **Explicit verification works.** `verifyTask` (`src/farmbench/engine/delegation.ts#verifyTask:186-228`) rejects terminal tasks with `TASK_NOT_REVIEWABLE`, non-supervisors with `MANAGER_NOT_FOREMAN`, and a wrong manager with `NOT_TASK_MANAGER`; success writes `status: 'verified'` and `reviewState: 'reviewed_ok'|'reviewed_bad'`. Blocker/clarify/refuse/reinstruct are implemented at `:303-432`.
- **Read-only review tools now work in reflection.** `availableToolsForSession` allows `tool.readOnly === true || tool.name.startsWith('get_')` during reflection (`src/farmbench/runner/dispatcher.ts:482-497`), closing v2 CF-7. Seed-1 probe: `get_task_queue` and `get_org_chart` both OK while the session reported a reflection phase. Mutations such as `verify_task` remain phase-gated by the night guard, so an agent still has to review inside the interactive phases.

## What is broken or missing now

**HD-3 (Medium) — coaching eligibility and feedback history are invisible.** `coach_worker` refuses a hand with `tasksCompleted < 1` (`worker-performance.ts:130-132`), returning `VALIDATION_ERROR` with `enablingTool: 'assign_task'`, but neither `get_worker_performance` (`labor-performance.ts:111-121`) nor `readiness.crew` (`observe.ts:236-252`) publishes `tasksCompleted`, `coachingCount`, `warningCount`, `reworkCount` or `reliabilityScore`. Seed-1 probe: the first `coach_worker(W-2)` failed and only succeeded after a task had been scored at Night. An absentee manager cannot see why coaching was refused or how close a hand is to a cap. Fix: add those counters and `reliabilityScoreFor(state, workerId)` to `workerPerformanceReport` and `CrewReadinessObservation`, plus a test.

**HD-1 (Medium, shared) — explicit verification is not rewarded distinctly.** `delegationQuality` awards the same `1` to an explicit `verify_task` review and to a Night auto-verification (`worker-performance.ts:58,60`), so a hands-off manager who never opens the review queue scores as well as one who reviews every critical task. See stage 1 and `findings-and-fixes.md`.

**Info — the manual-review window is short.** A critical task left unreviewed is closed by Night (`advanceDelegationNight`), so the agent must call `verify_task` in the same day; the `crew:review_backlog` alert names `get_task_queue` and `verify_task` but reflection reads cannot mutate, so the actionable window is the interactive phases.

## How to fix

1. Surface `tasksCompleted`/feedback counts/reliability in performance readouts and observation. [HD-3]
2. Mark auto-verified tasks and give them less than full review credit in `delegationQuality`. [HD-1]
3. Keep the EWMA and once-only scoring; add a test that a coached hand outranks an identical uncoached hand after `planChore`.
4. Add a `verify_task` callId/alternatives hint to the review-backlog alert so an agent knows it must act before Night.
