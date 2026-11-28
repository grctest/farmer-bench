# Stage 5 — Task lifecycle — large-crew farmer

**Verdict: Partially functional. Evidence: source-verified.**

`verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task` and `reinstruct_task` must keep messages bounded, re-score instruction quality, honour autonomy thresholds and fail closed at Night.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | task lifecycle tools | `tools/registry/delegation.ts` | one registration per tool | source-verified |
| Terminal guard | re-review of terminal task | `TASK_TERMINAL` | no second score | source-verified |
| Night gate | `engine/delegation.ts#advanceDelegationNight` | critical unreviewed work fails closed | source-verified |
| Withholding | `engine/labor.ts#failedReviewWithholdingCents` | now surfaced in `tools/registry/labor-performance.ts:145` | source-verified (partial CRE-05 fix) |
| Autonomy decision | `engine/worker-performance.ts#setAutonomyPolicy` | engine-side, absent from task result rows | source-verified (CRE-05) |

## Trace

- **Exposed / reachable:** lifecycle tools registered and gated on employed workers.
- **Executed / effective:** terminal tasks cannot be re-reviewed; messages bounded and visible; instruction quality re-scored.
- **Observable / recoverable:** withholding now disclosed; autonomy threshold decision is not (CRE-05).
- **Settled / durable:** Night pass fails closed on unreviewed critical work; postings reconcile.
- **Repeatable:** guard paths fail safely.

## What works
Withholding disclosure is now live (`labor-performance.ts:145`); terminal guards and Night fail-closed are in place.

## What is broken or missing
CRE-05 (Low) — `autonomyDecision` (and a `reviewDeadlineDay`) are not present in task results/queue rows.

## How to fix
Add `autonomyDecision`, `withholdingCents` (already computed) and `reviewDeadlineDay` to task results in `tools/registry/delegation.ts#delegationToolEntries`.
