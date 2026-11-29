# Task lifecycle — large-crew multi-foreman farmer

**Verdict: Partially functional — withholding disclosed, autonomy decision hidden (CRE-05).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task` | task registry live | source-verified |
| Terminal guard | terminal tasks cannot be re-reviewed | live | source-verified |
| Messages | bounded + visible | live | source-verified |
| Withholding | `failedReviewWithholdingCents` (`labor-performance.ts:145`) | disclosed | source-verified (resolved half) |
| Autonomy | `setAutonomyPolicy:191` decisions absent from results (CRE-05) | hidden | source-verified |

## Trace

Review discipline, bounded messages and withholding are live; only the autonomy decision and review deadline are absent from task results (CRE-05 Low).

## How to fix

Add `autonomyDecision`, `withholdingCents` and `reviewDeadlineDay` to delegation task results.
