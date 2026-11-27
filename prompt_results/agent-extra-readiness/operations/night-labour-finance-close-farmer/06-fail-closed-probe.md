# Stage 6 — Fail-closed probe

## Question

Inject unreviewed critical delegation: does payroll/scoring block rather than silently change?

## Intended contract (docs)

`lat.md/scheduler.md#Supervisor hierarchy`: "critical unreviewed work fails closed." The audit prompt §3.6 asks whether payroll/scoring block; §4 calls out the seam "unreviewed critical delegation silently changes payroll and scoring, because … review is advisory."

## What works

- The injected task does fail closed at the task level: P2 (`--seed 1`, `night_check` assigned day 1, left unreviewed, observed morning day 3) shows `status:"failed"`, with `delegationQuality 0.3` and `performanceScore 0.68` — both move measurably versus the reviewed branch (`verified`/`reviewed_ok`, `1`, `0.88`).
- The reviewed and unreviewed branches are otherwise identical runs: same seed, same hire (`W-1`), same task id `TASK-0-1-1`, same advance calls (7), same pre-night hash `4cf70296…`. The comparison is a genuine controlled probe, not two different scenarios.
- The pre-Night warning is live (P7): `reviewBacklog {criticalUnreviewed:1}` plus the `crew:review_backlog` alert naming `get_task_queue` and `verify_task`.

## What is broken or missing for an AI agent

- **Nothing blocks; only advisory metrics change.** P2 `differences`: `navEqual:true`, `wagesEqual:true`, `cashEqual:true`, `performanceEqual:false`, `delegationQualityEqual:false`, `stateHashEqual:false`. Payroll pays the full $180 bill and NAV is `21152114` in both branches. This confirms the prompt's suspected advisory seam: review cannot change a money decision.
- **The fail event is silent.** P7 post-fail: `reviewBacklog:null`, `reviewBacklogAlert:false`, `alertsMentioningTask:[]`, `failureNoticeCodes:["TASK_VAGUE"]` (the assignment notice only). An agent that does not proactively call `get_task_queue` or `get_delegation_status` never learns the work failed — and those tools return only `status:"failed"` with no reason, due day, or pay impact.
- **No "blocked" concept exists to surface.** There is no `payroll_blocked_by_review`, no escrow/withhold field, and no code path that consults `reviewState` in `settleWorkerPay`, `payrollPenaltyNight` or `scoreFarmRun`. So stage 6's "see why payroll or scoring was blocked" has no underlying state to explain.

## Fix

1. Make the fail-closed outcome financial: withhold the failed critical task's pay share in `createLaborSystem`/`settleWorkerPay` (stage 5 Fix 1) and post a `REVIEW_FAILURE_LIABILITY` ledger line in `createFinanceSystem` (stage 4 Fix 1).
2. Emit a `CRITICAL_TASK_REVIEW_FAILED` notice at `delegation.ts:265-275` with task id, worker, kind, withheld cents and `enablingTool:'verify_task'`, and add a persistent observation view for failed critical reviews.
3. Add a fail-closed contract test: with `--seed 1`, an unreviewed critical `night_check` must change `wagesPayableCents`, `cashCents` or `navCents` relative to the verified control, and must produce an agent-visible notice.

## Evidence citations

`--seed 1` probes P2, P7 (README table); `src/farmbench/engine/delegation.ts#advanceDelegationNight:232-278`; `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight:228-289`, `#delegationQuality:57-73`; `src/farmbench/engine/labor.ts#settleWorkerPay:91-99`; `src/farmbench/engine/observe.ts#criticalUnreviewed:1511`, `#reviewBacklogAlert:1665`; `src/farmbench/tools/registry/delegation.ts#get_delegation_status:294-339`, `#get_task_queue:103-129`.
