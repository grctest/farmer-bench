# Stage 6 - Stand value

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_nav_breakdown` registered. |
| Reachable | pass | Read-only. |
| Executed | pass | `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` scales biological yield by `gddAccrued/gddTarget` capped at 1, subtracts the provisional harvest cost, and returns zero for failed/non-annual stands; `src/farmbench/engine/scoring.ts#computeNav` folds it in. |
| Effective | pass | A thin stand is valued down through `populationFactor` and yield; a queued or proposed order has no stand and therefore no phantom value. |
| Observable / recoverable | pass | NAV breakdown lists the growing-crop bucket. |
| Settled / durable | pass | Value recomputes from persisted stand state. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Engine: `growingCropValueCents`, `computeNav`.
- Persisted state: stand.
- Ledger/NAV: growing crop bucket.
- Exact symbols as above.

## Notes

No defect found.
