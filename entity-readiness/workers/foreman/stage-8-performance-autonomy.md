# Stage 8 — Performance, coaching, and autonomy

**Stage verdict:** Partially functional. Coaching/warnings/policy writes persist and feed `taskReviewScore`, and `autoVerify` has a single writer; but review power itself comes from the role, not from `set_autonomy_policy` (FW-02), and the policy is not observable (FW-05).

## What the stage must do

`workerPerformanceTier`, `coachWorker` and `warnWorker` must change persisted foreman performance and feed `taskReviewScore` and review authority. `setAutonomyPolicy` must be the sole grant of review power, `autoVerify` must not be settable by a caller without the tool, and a failing review must be recoverable rather than destructive.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `workerPerformanceTier` maps a 0..1 score to strong/steady/watch/poor | `worker-performance.ts:37-49` | source-verified |
| `coachWorker` (+0.05) and `warnWorker` (−0.10) persist `performanceScore` on the seam with caps | `worker-performance.ts:131-188` | source-verified |
| `advanceWorkerPerformanceNight` folds terminal tasks into the rolling score once | `worker-performance.ts:231-293`; Night caller `labor-system.ts:593` | source-verified |
| `taskReviewScore` reads the seam's `performanceScore` and `delegationQuality` | `worker-performance.ts:85-99` | source-verified |
| `setAutonomyPolicy` is the **only** writer of `reviewThreshold`/`autoVerify`; handler role-gates to foreman | `worker-performance.ts:191-229`; `labor-performance.ts:68-107`; caller scan | source-verified |
| Review power is NOT granted by `setAutonomyPolicy`: `verifyTask` uses `canSupervise` (role) | `delegation.ts:51-59,211-220` | source-verified |
| Failed review recovers via `verify_task`/`reinstruct_task` without destroying state | `delegation.ts:191-234,383-440`; tools `delegation.ts:57-86,215-241` | source-verified |
| Runtime score movement or policy write | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` — domain `labor`, actions named identically, phase `M/A/E` (read tool phase `*`), `tools/registry/labor-performance.ts:19-147`. Generated fallback schemas admit `workerId`/`worker_id`, `reviewThreshold`, `autoVerify` (`input-schema-fallbacks.json` `set_autonomy_policy`; COMMON keys). `reinstruct_task` schema admits `taskId`, `managerId`, `instructionText`/`instruction` (`tools/registry/delegation.ts:215-241`).

**Registration / availability predicate.** Each registered once (`registry.ts:432-441`); no state predicate on the performance tools, but handlers require an employed worker and (for policy) the `foreman` role (`worker-performance.ts:197-208`). `reinstruct_task` is hidden until the first hire (`delegation.ts:222-223`).

**Handler.** `coach_worker` / `warn_worker` call the engine helpers and map failures to `VALIDATION_ERROR` with `enablingTool:'assign_task'` for no completed task (`labor-performance.ts:29-64`). `set_autonomy_policy` defaults `reviewThreshold` to 0.5 and requires `autoVerify === true` (`:75-85`), returning `FOREMAN_NOT_AUTHORISED` with `promote_worker`/`hire_worker` hints (`:94-103`).

**Engine mutation.** `coachWorker` raises the seam score by `FEEDBACK_SCORE_STEP = 0.05` only when `tasksCompleted ≥ 1` (`worker-performance.ts:143-154`); `warnWorker` lowers by 0.10 with `MAX_WARNINGS = 6` (`:170-182`); `setAutonomyPolicy` writes the 2-dp threshold and `autoVerify` (`:216-220`). `advanceWorkerPerformanceNight` updates EWMA score, `tasksCompleted`, `reworkCount`, `incidentCount` and `lastScoredTaskId` once per task (`:272-290`).

**Scheduler / Night caller.** `advanceWorkerPerformanceNight` is called from `runNightDomainPasses` (`labor-system.ts:593`). `taskReviewScore` is consumed by `advanceDelegationNight` (`delegation.ts:269`) after delegation Night closes overdue tasks. No scheduler caller reads `reviewThreshold` directly.

**Persisted state + invariants.** Performance, coaching/warning counts and policy live on `WorkerSeamState` (`foundation-seams.ts:305-341`; `state-seams.md:17`). Scores are bounded to [0,1] by `workerPerformanceTier` and the clamp arithmetic (`worker-performance.ts:41-48,146-149,174-177`). `assertStateInvariants` validates seam-bound ids (`invariants.ts:11`); `assertDelegationState` validates review states (`invariants-extra.ts:483-554`). All pass source review.

**Observation / alert.** `get_worker_performance` publishes score/tier, morale band, resignation risk, tasks/coaching/warnings/rework/incidents, reliability, `delegationQuality`, `failedReviewTaskIds` and `reviewWithheldCents` (`worker-performance.ts:296-331`; `labor-performance.ts:118-143`). `readiness.crew` carries the same `performance` object (`observe.ts:745-748`; `observe-views.ts:1927`). The configured `reviewThreshold`/`autoVerify` are **not** published (FW-05).

**Ledger / NAV settlement.** Performance actions post no ledger entry and no cash benefit — by published design (`labor-performance.ts:28` description "no free cash benefit"). The economic consequence is indirect: a poor score lowers `taskReviewScore`, which can prevent Night auto-verification and withhold pay via `settleWorkerPay` (`labor.ts:125-167`). No mint.

**Exact source symbols.** `workerPerformanceTier` `worker-performance.ts:41`; `coachWorker` `:132`; `warnWorker` `:163`; `setAutonomyPolicy` `:191`; `taskReviewScore` `:85`; `advanceWorkerPerformanceNight` `:232`; `workerPerformanceReport` `:296`; `verifyTask` `delegation.ts:191`; `coach_worker` tool `labor-performance.ts:24`; `set_autonomy_policy` tool `:70`. All `source-verified`.

## Gate detail

- **Exposed:** pass — four performance tools plus `reinstruct_task`, each registered once with complete generated schemas.
- **Reachable:** pass — coach/warn need a completed task; policy needs a foreman; failures name enabling tools.
- **Executed:** pass — dispatcher routes to real seam writes; Night scorer wired.
- **Effective:** partial — scores/policy persist and scores gate auto-verification, but policy does not grant review power (FW-02).
- **Observable and recoverable:** partial — scores visible; policy values hidden; failed reviews recoverable (FW-05).
- **Settled and durable:** pass — seam state survives ticks and year boundaries.
- **Repeatable and economical:** technical pass; economic Not verifiable (no measured score→profit delta and no probe).

## Findings touching this stage

FW-02 (High), FW-05 (Medium). See `findings-and-fixes.md`.
