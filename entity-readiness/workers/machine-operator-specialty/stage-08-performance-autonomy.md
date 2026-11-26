# Stage 8 — Performance, coaching and autonomy

**Gate result: Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PASS.**

Rolling work quality, coaching, warnings, autonomy thresholds and delegation quality are live and observable, and skill reaches harvest settlement. The role-specific weakness is that the settlement multiplier (`workerSkillFactor`) combines performance and skill but **not fatigue**: a tired operator slows productive hours (`slipForOperator`) and can be paused at fatigue ≥90, yet does not incur a fatigue-driven harvest loss/quality debit. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` (`tools/registry/labor-performance.ts:23,111`) | `labor` | `laborPerformanceToolEntries` at `registry.ts:172` | generated fallback with `workerId`, `reviewThreshold`, `autoVerify`, coaching note |
| `train_worker` (`labor-training.ts:26`) | `labor` | labor-training group | +0.1 skill per paid session |
| `manage_workforce` action `specialty` | `labor` | workforce group | assigns 0.6-gated specialty |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `advanceWorkerPerformanceNight` scores done/verified/failed/refused tasks once and stores on worker seam | `engine/worker-performance.ts`; `labor-system.ts:593` | source-verified |
| `coachWorker` / `warnWorker` move the score; `setAutonomyPolicy` sets `reviewThreshold` + `autoVerify` | `engine/worker-performance.ts#coachWorker/warnWorker/setAutonomyPolicy`; `tools/registry/labor-performance.ts` | source-verified |
| `delegationQuality` feeds `deriveConductProfile` as `delegationQualityPct` | `engine/worker-performance.ts#delegationQuality`; `runner/conduct.ts#deriveConductProfile` | source-verified |
| Three scores are deliberately separate (reliability / performance / delegation) | `machinery-labor.md` design; `task-assignments.ts#DEFAULT_RELIABILITY_SCORE`, `worker-performance.ts#DEFAULT_PERFORMANCE_SCORE` | source-verified |
| `reviewThreshold` gates critical-task auto-verification at Night | `engine/delegation.ts:258-280` | source-verified |
| High skill reduces harvest loss/value debit; low skill increases it | `engine/workforce.ts:650-661` (`workerSkillFactor`); `engine/crop-completion.ts:1147` | source-verified |
| Fatigue modulates productive hours but **not** `workerSkillFactor` | `engine/scheduler/index.ts:591-602` (`slipForOperator`); `workforce.ts:650-661` (no fatigue input) | source-verified |
| Agent can see a performance score and next enabling action | `get_worker_performance` (`labor-performance.ts:111`); alerts name `train_worker`, `coach_worker`, `repair_machine` | source-verified |

## Full trace

1. **Public action:** `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance`, `train_worker`.
2. **Registration/availability:** non-placeholder labor tools; `set_autonomy_policy` applies to an employed foreman (design gate in `worker-performance.ts`).
3. **Validation/normalization:** generated closed schemas; `reviewThreshold`/`autoVerify` validated in `setAutonomyPolicy`.
4. **Handler:** `worker-performance.ts#coachWorker/warnWorker/setAutonomyPolicy` upsert worker seam fields; `labour-management.ts#trainWorker` raises `worker.skill`.
5. **Engine mutation:** `workerSeams.{performanceScore, coachingCount, warningCount, reviewThreshold, autoVerify}`, `worker.skill`.
6. **Scheduler / Night caller:** `advanceWorkerPerformanceNight` runs in `runNightDomainPasses` (`labor-system.ts:593`); `advanceDelegationNight` (`delegation.ts:237`) consults `autoVerify`/`reviewThreshold` for critical work; `operatorQualifiedForOperation` reads fatigue at bind/each tick; harvest settlement reads `workerSkillFactor`.
7. **Persisted state + invariants:** `assertWorkerSeams` bounds performance/review fields (`invariants-foundation.ts:390-430`); scores survive ticks because they are stored seams.
8. **Observation / alert:** `get_worker_performance` publishes morale band, resignation risk, reliability, performance, delegation quality; readiness view publishes `operatorQualified` (`observe-views.ts:1933`).
9. **Ledger / NAV settlement:** coaching itself is a bounded action; skill/perf change harvested lot value via `settledValueFactor` (`crop-completion.ts:1138-1184`) → sale cash → NAV.

## Gaps carried to `findings-and-fixes.md`

- `F-09` (carried) — add a fatigue term to the harvest-loss settlement factor so a fatigued operator does not grade identically to a rested one.
- `F-01` (carried) — a high "performance" score does not repair the missing specialty/0.6 floor at binding.
