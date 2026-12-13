# Stage 6 - Fail-closed probe

Source-traced: inject an unreviewed critical delegation and see what changes. No runtime probe in this batch.

## Trace

1. A critical lifecycle task is assigned and left unreviewed past its day.
2. `advanceDelegationNight` marks it `failed` with verification reason `unreviewed_critical` (`src/farmbench/engine/delegation.ts:471-508`).
3. Payroll withholds its priced hours from the worker's accrued pay (`labor-system.ts:976-999`; `labor.ts:444-460`, `:364-406`) and emits `CRITICAL_TASK_REVIEW_FAILED` with `verify_task`.
4. Performance scores the failed task as quality 0 (`worker-performance.ts:294-309`), increments the incident count (`:324-327`).
5. The observation publishes `reviewBacklog.criticalUnreviewed` + task ids (`observe.ts:3934-3940`) and a critical alert (`observe-views.ts:4337-4343`).
6. Scoring: the conduct profile counts `unreviewed` tasks (`runner/conduct.ts:319-345`) and the rankability policy would exclude an attempt when `unreviewed > verified` or `reviewedBad > 0` (`runner/rankability.ts:57-79`). **But** the attempt record only passes `{ outcome, failureClass }` to that policy (`season/attempt.ts:574-577`; `validity/gates.ts:753-755`), so the exclusion does not fire (F1).

## Verdict

Payroll and worker scoring fail closed at the worker level; the attempt-level ranking consequence is not wired. Nothing silently pays unreviewed critical work in full.

## What is missing

- A live caller that hands `verification`/`delegatedReview` telemetry to `shouldExcludeFromRanking`, so the documented exclusion actually applies.
