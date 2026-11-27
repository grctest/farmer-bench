# Stage 5 — Task lifecycle

**Question:** Do verify/blocked/clarify/refuse/reinstruct preserve bounded, visible messages, re-score instruction quality, honor autonomy thresholds and fail closed at Night?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Task lifecycle tools registered | `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` (orders 112–120.5) | source-verified | Pass |
| `gradeTaskWork`, `reliabilityScoreFor` exported | `src/farmbench/engine/task-assignments.ts` | source-verified | Pass |
| `delegationQuality` and `DEFAULT_PERFORMANCE_SCORE` exported | `src/farmbench/engine/worker-performance.ts` | source-verified | Pass |
| `deriveConductProfile` consumes delegation quality once per task | `src/farmbench/runner/conduct.ts:424,487` | source-verified | Pass |
| `advanceDelegationNight` fails closed on unreviewed critical work | `engine/delegation.ts:379`; `labor-system.ts:686` | source-verified | Pass |
| `setAutonomyPolicy` thresholds honored | `worker-performance.ts#setAutonomyPolicy` | source-verified | Pass |

## Trace

- **Public tools:** `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`.
- **Handler:** terminal tasks cannot be re-reviewed; messages bounded and visible in task state; `reinstruct_task` re-scores instruction quality.
- **Engine mutation:** task review outcome, worker reliability/performance stamp, conduct inputs.
- **Night caller:** `advanceDelegationNight` resolves overdue/unreviewed work, with unique notice ids.
- **Observation:** task queue shows review state and messages; `get_worker_performance` shows performance/reliability.
- **Ledger/NAV:** failed review withholding via `engine/labor.ts#failedReviewWithholdingCents` line 249; no state corruption from terminal re-review.

## What works

Quality, attendance reliability and review discipline are separate signals that feed conduct once per task (`lat.md/v6-remediation.md` and `conduct.ts`). Night fails closed on critical unreviewed work, so a crew cannot silently accumulate unaudited output. Messages are bounded and visible.

## What is broken or missing

Autonomy thresholds are engine-side; an agent that sets a permissive policy may not see which tasks were auto-accepted versus reviewed until the next `get_task_queue`. Withholding amounts are computed in `labor.ts` but not surfaced in the review result, so an agent cannot see the financial consequence of a failed review immediately.

## Fix

Add `autonomyDecision`, `withholdingCents` and `reviewDeadlineDay` to each task-lifecycle result and to `get_task_queue` rows.

## Regression scenarios

- **Positive:** verify a completed task once → quality/reliability updated, conduct sees it once, no further re-review allowed.
- **Negative:** verify a terminal task twice → specific `TASK_TERMINAL` code with no second score or withholding.
