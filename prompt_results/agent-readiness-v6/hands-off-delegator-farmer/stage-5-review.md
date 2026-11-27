# Stage 5 — Review — hands-off delegator

## Stage verdict

Partially functional.

## Scope

Use `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task` and `reinstruct_task` to close/recover the review loop; verify terminal-task rejection, manager-only review, instruction re-scoring, `coach_worker`/`warn_worker` bounds, rolling performance and distinct reliability/performance/delegation-quality metrics.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | review tools in `delegationToolEntries`/`laborPerformanceToolEntries`; M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `taskId`, `outcome`, `message` aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `canSupervise` manager-only guard `delegation.ts:206` | Enforced | source-verified |
| Handler | `verifyTask` `:186`, `reinstructTask` `:379` | Real handler | source-verified |
| Engine mutation | review source written `:221/:273`; instruction re-scored; bounded messages | Mutates | source-verified |
| Scheduler / Night caller | `advanceDelegationNight` `labor-system.ts:549` | Runs | source-verified |
| Persisted state / invariants | `assertDelegationState` | Guarded | source-verified |
| Observation | `workerPerformanceReport` limited fields | Partial | source-verified |
| Ledger / NAV / scoring | `failedReviewWithholdingCents` `labor.ts:170`; conduct metrics | Settled | source-verified |

## Positive path

`verifyTask` records a manager review with `reviewSource: 'manager'`; `reinstructTask` re-scores and audits replacement wording; terminal tasks cannot be re-reviewed; coach/warn steps are bounded (`worker-performance.ts:144`,`:172`). `delegationQuality` now separates auto from manager review.

## Negative / guard path

`workerPerformanceReport` returns only score, tier, moraleBand and resignationRisk; coaching/warning/rework/incident counters stay internal. The agent cannot observe why a conduct profile degraded or which metric (reliability vs performance vs delegation quality) drove a review consequence.

## Exact citations

- `src/farmbench/engine/delegation.ts#verifyTask` (`:186`)
- `src/farmbench/engine/delegation.ts#reinstructTask` (`:379`)
- `src/farmbench/engine/worker-performance.ts#delegationQuality` (`:57`)
- `src/farmbench/engine/worker-performance.ts#workerPerformanceReport` (`:292`)
- `src/farmbench/engine/labor.ts#failedReviewWithholdingCents` (`:170`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| HD-02 | Medium | Performance report omits reliability/coaching/warning/rework/incident counters. |
