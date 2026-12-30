# 08 — Performance, autonomy and supervision

**Stage verdict: pass.**

## Trace

| Step | Evidence | Evidence class |
|---|---|---|
| Owner is root reviewer | `verifyTask` accepts `reviewerId === ORG_OWNER_ID` unconditionally (`delegation.ts:303-383`); `verify_task` defaults reviewer to `ORG_OWNER_ID` (`tools/registry/delegation.ts:96`) | source-verified |
| `setAutonomyPolicy` | requires an employed worker and a `foreman` role (`worker-performance.ts:198-240`); owner not in workers → `UNKNOWN_WORKER` | source-verified |
| `coachWorker` / `warnWorker` | require employed worker (`worker-performance.ts:139-196`) → owner `UNKNOWN_WORKER` | source-verified |
| `workerPerformanceTier` | pure score→tier helper (`worker-performance.ts:42`); surfaced in `get_worker_performance` and crew readiness | source-verified |
| Delegating review does not transfer root | foreman override requires manager equality, `autoVerify`, and `taskReviewScore >= 0.9` (`delegation.ts:354-362`); owner remains undo/review authority | source-verified |
| Performance/fatigue affect assignments | `workerAvailable` (fatigue ≥ 90, absence) and `workerPerformance` (seam score) drive `qualifiedOperations` readout and the `delegationQuality` conduct profile (`workforce.ts`, `observe-views.ts:7240`) | source-verified |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | yes — `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` | `tools/registry/labor-performance.ts` |
| Reachable | yes for hired staff; owner correctly refused | `worker-performance.ts` |
| Executed | yes — engine mutations persisted on worker seam | `worker-performance.ts` |
| Effective | yes — grading affects reviews/autonomy outcome | source-verified |
| Observable | yes — `readiness.crew[].performance`, `delegationPolicies`, `reviewBacklog` | `observe.ts:4749` |
| Settled / durable | yes — seam validated by invariants | `invariants-extra.ts` |
| Repeatable | not re-probed | — |

## Gaps

- None beyond F-08 (owner harvest settlement skill factor) and F-14 (delegateWorkOrder
  availability reliance on callback).
