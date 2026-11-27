# Stage 8 — Performance, coaching and autonomy

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `get_worker_performance`, `coach_worker`, `warn_worker`, `set_autonomy_policy` (`src/farmbench/tools/registry/labor-performance.ts`; schema keys include `workerId`, `reviewThreshold`, `autoVerify`); `train_worker` `src/farmbench/tools/registry/labor-training.ts:31` | Exposed; `train_worker` explicitly does not grant certification | source-verified |
| Registration / availability predicate | `laborPerformanceToolEntries` (`lat.md/tool-catalog.md:35`); `trainWorker` via labor tools | Provider-visible after hire context | source-verified |
| Handler | `coachWorker`, `warnWorker`, `setAutonomyPolicy` `src/farmbench/engine/worker-performance.ts`; `trainWorker` `src/farmbench/engine/labour-management.ts` | Real bounded feedback actions | source-verified |
| Engine mutation | `reliabilityScoreFor` `src/farmbench/engine/task-assignments.ts:381-391`; `noShowProbFor` `:394-401`; `rollWorkerReliabilityNight` `:437-473`; `performanceScore`/`advanceWorkerPerformanceNight` `src/farmbench/engine/worker-performance.ts`; `workerSkillFactor` `src/farmbench/engine/workforce.ts:650-661` | Three distinct scores (reliability/work quality/review discipline); coaching moves skill/score | source-verified |
| Scheduler / Night caller | `rollWorkerReliabilityNight` + `advanceWorkerPerformanceNight` called from `runNightDomainPasses` `src/farmbench/engine/labor-system.ts:592-593`; `advanceDelegationNight` consults `reviewThreshold/autoVerify` `src/farmbench/engine/delegation.ts:260-269`; `SPECIALTY_SKILL_DELTA=0.1` `task-assignments.ts:416-428` affects guard-chore quality | Live Night and dispatch coupling | source-verified |
| Persisted state + invariants | `WorkerSeamState` performance/coaching/autonomy fields `src/farmbench/engine/state/foundation-seams.ts`; bounds checked in `invariants-extra.ts:1130-1134` | Scores persist | source-verified |
| Observation / alert | `CrewReadinessObservation.performance` `observe.ts:745-748`; `get_worker_performance`; `readiness.reviewBacklog` `:1519-1523` | Agent sees a score and next enabling actions (retrain/reassign/replace via `manage_workforce`, `assign_task`, `fire_worker`) | source-verified |
| Ledger / NAV settlement | No direct NAV asset for a score; performance changes chore pay quality and attendance; `skill` changes exam pass probability (`workforce.ts:584-586`) | Economic influence indirect but real | source-verified |

## Full trace

- **Public tool/action + schema.** `coach_worker`, `warn_worker`, `set_autonomy_policy(reviewThreshold, autoVerify)`, `get_worker_performance`, `train_worker`.
- **Registration/availability.** Single entries; no placeholders.
- **Handler.** Coaching/warnings move the worker-seam performance score within bounds; autonomy sets a 0..1 review floor; `attemptCertification` raises skill +0.1 on pass; `train_worker` raises skill without a cert.
- **Engine mutation.** `advanceWorkerPerformanceNight` scores verified/done/failed/refused chores once using `gradeTaskWork`; `rollWorkerReliabilityNight` folds duty attendance. `specialtySkillFactor` gives +0.1/-0.1 quality for a matched/mismatched `spray_guard` assignment; a mismatched spray specialty therefore changes guard-chore quality.
- **Scheduler/Night.** Autonomy gate is consulted at Night for critical unreviewed work; `workerSkillFactor` prices skill into skill-sensitive settlement. A high-skill certified spray hand differs from a low-skill one in exam pass probability, chore quality and applied spray efficacy (efficacy comes from calibration/setup/stock, not directly from worker skill — see SH-12).
- **Persisted state/invariants.** Bounded seam fields survive ticks.
- **Observation/alert.** `readiness.crew[].performance` and `get_worker_performance` expose the score; enabling actions are discoverable through `manage_workforce`, `assign_task` and `fire_worker`.
- **Ledger/NAV.** No score asset; no money minted by coaching.

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Performance tools exposed |
| Reachable | Pass | After hire |
| Executed | Pass | Night scorers have live callers |
| Effective | Partial | Score/reliability live; applied spray quality does **not** read worker skill (SH-12 style gap) |
| Observable | Pass | Score and next actions published |
| Settled | Pass | No unsafe settlement |
| Repeatable | Not re-probed | — |

## Stage verdict

**Partially functional.** Coaching, autonomy and the three separate performance measures are wired and observable; the specific claim that a high-skill certified hand changes *spray application quality and drift risk* is only indirectly supported (through certification, guard-cover and exam odds), not through the spray settlement path.
