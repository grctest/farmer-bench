# Stage 6 — Scores

**Stage verdict: Partially functional** — the three scores are computed and persisted separately and feed conduct/NAV-adjacent reads, but the provider-facing schema prevents the agent from recording a bad review or granting foreman self-review, so one of the three levers is effectively read-only.

## Public surface and availability

| Tool / action | Registration | Phase / availability | Schema |
|---|---|---|---|
| `coach_worker` | `labor-performance.ts:23-47` | `M/A/E` | generated; `worker_id` admitted |
| `warn_worker` | `labor-performance.ts:49-65` | `M/A/E` | generated; `worker_id` admitted |
| `set_autonomy_policy` | `labor-performance.ts:67-106` | `M/A/E` | generated; `worker_id`, `review_threshold` admitted; **`autoVerify` dropped by `mutationToolArgKeys`** |
| `verify_task` | `registry/delegation.ts:66-116` | `M/A/E`; available once an employed worker exists | generated; `task_id` admitted; **`outcome`, `reviewer_id` dropped by `mutationToolArgKeys`** |
| `get_worker_performance` | `labor-performance.ts:109-150` | `*` | generated; `worker_id` admitted |

Evidence: `input-schema-fallbacks.json` records `verify_task: [action, outcome, reviewerId, reviewer_id, taskId, task_id]` and `set_autonomy_policy: [..., autoVerify, reviewThreshold, ...]`, but the committed provider artifact `docs/reference/tools/labor-4.json:222-286` omits `outcome`/`reviewer_id`, and `registry.ts#mutationToolArgKeys` drops `autoVerify` because its words are not in the description. **source-verified + committed-artifact**.

## Evidence matrix

| Gate | Verdict | Evidence (class) |
|---|---|---|
| Exposed | **Partial** | all five tools registered once with correct phase/domain; required score-changing arguments `outcome` and `autoVerify` are not advertised — **CD-03** **source-verified + committed-artifact** |
| Reachable | Pass | `coachWorker` requires ≥1 completed task (`worker-performance.ts:150-152`); `warnWorker` and `setAutonomyPolicy` require an employed hand, and the latter a rested foreman (`:170-219`); `verifyTask` requires a manager with authority (`delegation.ts:378-387`) **source-verified** |
| Executed | Pass | `coachWorker`/`warnWorker` write `performanceScore`, counters; `setAutonomyPolicy` writes `reviewThreshold`/`autoVerify`; `verifyTask` writes `reviewState`/`reviewSource` and releases escrow on a successful reopen (`delegation.ts:388-445`) **source-verified** |
| Effective | Pass — **except CD-03** | three scores remain separate: `reliabilityScoreFor` (attendance, default 0.85, `task-assignments.ts:204,419`), `performanceScore` (rolling work quality, default 0.85, `worker-performance.ts:27,53`), `delegationQuality` (review discipline, default 0.5, `:29,62-78`). `advanceWorkerPerformanceNight` folds each finished task once via sorted `lastScoredTaskId` guard (`:269-331`); `rollWorkerReliabilityNight` folds day attendance (`:483-519`); `delegationQuality` feeds `deriveConductProfile.delegationQualityPct` (`conduct.ts:394,427,490`) **source-verified** |
| Observable/recoverable | Pass | `get_worker_performance` publishes `performance`, `delegationQuality`, `reviewThreshold`, `autoVerify`, `failedReviewTaskIds`, `reviewWithheldCents` with `enablingTool: 'verify_task'` (`labor-performance.ts:132-147`); `readiness.reviewBacklog` lists `criticalUnreviewed` ids (`observe.ts:3347,4642-4649`) **source-verified** |
| Settled/durable | Pass | scores live on bounded `workerSeams`; failed critical work fails closed before payroll (`labor-system.ts:645-666`), `settleWorkerPay` withholds and emits `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool: 'verify_task'` (`labor.ts:399-441`), `verifyTask` reopens and returns escrow to `wagesPayableCents` (`delegation.ts:406-442`). NAV counts unpaid wages (`scoring.ts#outstandingObligationsCents:1554-1584`) **source-verified** |
| Repeatable/economical | Pass | EWMA updates are bounded, per-task once-keyed by `lastScoredTaskId`, coaching/warning caps (4/6), task retention bounded; no money minted by score actions **source-verified** |

## Trace

- `advanceDelegationNight` → `advanceStandingDuties` → `rollWorkerReliabilityNight` → `advanceWorkerPerformanceNight` in `runNightDomainPasses` (`labor-system.ts:520-530`), with delegation closed earlier at `:649` so failed reviews exist before pay at `:959-983`. **source-verified**.
- `nightAutoVerify` consults `seam.autoVerify` and `taskReviewScore >= reviewThreshold` (`delegation.ts:380-386`; `worker-performance.ts#taskReviewScore:86-106`). Because `autoVerify` is not provider-advertisable, this branch is unreachable from a schema-following agent.
- `verifyTask` defaults `outcome` to `'ok'` (`registry/delegation.ts:81`) and `reviewerId` to the task's foreman manager before the owner (`:89-93`); a schema-following agent therefore cannot record `reviewed_bad` and may attribute a review to a foreman without an explicit grant. **source-verified**.

## Notes / limitations

- The sibling prior audit `prompt_results/agent-readiness-v6/large-crew-multi-foreman-farmer/findings-and-fixes.md` (historical) raised the same schema gaps as LCF-02/LCF-03; current source still exhibits them, so they are re-reported here under crew-development IDs.
- No runtime probe: score changes were not observed in a live season.
