# Stage 6 — Scores

The agent watches three deliberately separate numbers — rolling work quality, attendance reliability and review discipline — and expects them to affect settlement and review.

## Intended behavior

`lat.md/machinery-labor.md#Worker performance and coaching` is explicit: `reliabilityScoreFor` is attendance reliability (neutral `DEFAULT_RELIABILITY_SCORE`), `performanceScore` is rolling work quality (neutral `DEFAULT_PERFORMANCE_SCORE`), and `delegationQuality` is review discipline (neutral `DEFAULT_DELEGATION_QUALITY`); "they measure different behaviours and are not collapsed into one field." `lat.md/runner-scripts#Difficulty, conduct, and stewardship` adds that `deriveConductProfile` publishes delegation quality as `delegationQualityPct`.

## What works now

- The three constants and fields are genuinely separate: `DEFAULT_RELIABILITY_SCORE = 0.85` (`src/farmbench/engine/task-assignments.ts:168`, seam field at `foundation-seams.ts:307`), `DEFAULT_PERFORMANCE_SCORE = 0.85` (`src/farmbench/engine/worker-performance.ts:16`, seam `:323`) and `DEFAULT_DELEGATION_QUALITY = 0.5` (`worker-performance.ts:18`). No code merges them.
- **Work quality rolls for real.** `advanceWorkerPerformanceNight` (`worker-performance.ts:219-280`) runs in the Night labour pass (`src/farmbench/engine/labor-system.ts:542`), scoring each terminal lifecycle task once via bounded EWMA from review state / `workQuality` / failure status. It feeds `workerSkillFactor` (`src/farmbench/engine/workforce.ts:519-521`) into harvest settlement (`src/farmbench/engine/crop-completion.ts:960`) and chore grade (`src/farmbench/tools/registry/labor.ts:797`). `coach_worker`/`warn_worker` move it by bounded steps (`worker-performance.ts:119-175`). Probe: with no scored tasks, both hands stayed at the neutral 0.85, as designed.
- **Review discipline is separate and bounded.** `delegationQuality` (`worker-performance.ts:51-64`) gives constant partial credit (0.6) for unreviewed `done`/`verified` work and a neutral 0.5 with no tasks (unchanged from the large-crew CF-9 fix), and `deriveConductProfile` publishes it as `delegationQualityPct` (`src/farmbench/runner/conduct.ts:346`). Probe: `get_worker_performance` returned `delegationQuality: 0.5`.
- A foreman's `reviewThreshold` gates critical-task self-verification at Night via `taskReviewScore` (`worker-performance.ts:72-86`, `src/farmbench/engine/delegation.ts:252-264`), a separate conduct/review mechanic.

## What is broken or missing now

- **CD-2 (Medium): attendance reliability is frozen, not rolling.** `reliabilityScoreFor` (`task-assignments.ts:381-391`) reads only `seam.reliabilityScore`, which is written exactly once at hire from the market candidate (`src/farmbench/tools/registry/labor.ts:309-322`). No code recomputes it from present/late/no-show outcomes — not `rollTaskAttendance` (`:403-444`), not `advanceStandingDuties` (`workforce.ts:267-315`), not `advanceWorkerPerformanceNight`. So the "rolling attendance-reliability" score the persona watches is a **static hire-time number** (0.85 for the common explicit-skill hire), even after repeated no-shows. `noShowProbFor` (`:394-401`) likewise stays at its hire-time value, so attendance behaviour never changes future attendance risk.
- **CD-6 (Low): reliability is not in the agent-facing score readouts.** `get_worker_performance` returns `performance` (which includes moraleBand and resignationRisk) and farm-wide `delegationQuality`, but never the reliability score or a per-worker review count (`src/farmbench/tools/registry/labor-performance.ts:111-121`). The readiness view also omits it (`observe.ts:768-788`). Only `assign_task` echoes `reliabilityScore` in its result (`labor.ts:990`).
- Review discipline (`delegationQuality`) affects only terminal conduct reporting (`conduct.ts:346`); it does not feed settlement or any in-season economy, so an agent cannot improve profit by better review habits within the year.

## Exact fixes

1. Add a Night reliability roll: in `advanceWorkerPerformanceNight` (`worker-performance.ts:219-280`) or a new helper called from `runNightDomainPasses` (`labor-system.ts:535-554`), fold that day's duty completions and chore attendance into `seam.reliabilityScore` with a bounded EWMA and recompute `noShowProb` from it; add a seed-1 regression test with a forced no-show.
2. Add `reliabilityScore` and per-worker `reviewedTasks`/`reviewDiscipline` fields to the `get_worker_performance` payload (`labor-performance.ts:111-121`) and to `CrewReadinessObservation` (`observe.ts:768-788`), keeping the three numbers separate.
3. Document in `lat.md/machinery-labor.md#Worker performance and coaching` that review discipline is terminal-conduct-only, or wire a small in-season settlement effect (e.g. a quality bonus gated on `delegationQuality`) if the persona is expected to "watch" it for profit.
