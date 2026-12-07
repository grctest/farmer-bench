# Stage 3 - Deviation lookup

Trace how a deviation review is found for an out-of-range band.

## What the loop expects

`deviationReviewFor(result, reviews, asOf)` should return the single covering review or null.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Exported (`calibration.ts:1578`). |
| Reachable | Pass | Called by `calibrationAcceptanceGate` (`1437`), `calibrationEvidence` (`1660`, `1682`, `1689`). |
| Executed | Pass | Linear `reviews.find(...)` (`1583-1609`). |
| Effective | Pass | Returns the first matching review; `?? null` otherwise. |
| Observable/recoverable | Pass | Callers can inspect the returned review's decision and scope fields. |
| Settled/durable | Pass | Pure. |
| Repeatable/economical | Pass | Pure. |

## Per-stage trace

- Tool/schema: `deviationReviewFor`.
- Registration/availability: `calibration.ts`.
- Handler: `calibrationAcceptanceGate`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: returned review.
- Ledger/NAV: not applicable.

## Verdict

Fully functional as a lookup. Its scope predicate is assessed in stage 4.
