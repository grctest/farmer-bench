# Stage 4 - Scope validation

Does the lookup check the review's range and sourceVersion against the band?

## What the loop expects

A review should apply only when band id, source, observation range and source version all match.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Review scope fields (`calibration.ts:1473-1489`). |
| Reachable | Pass | `deviationReviewFor` (`1578`). |
| Executed | Pass | Predicate at `1584-1608`. |
| Effective | Partial | Band id and source id are exact-matched (`1585-1586`). Range is enforced (`1593-1604`). But `sourceVersion` is compared to the module constant `CALIBRATION_REVIEW_SOURCE_VERSION` (`1569`, `1587-1592`), not to the band's/source's version; and a review that omits `sourceVersion`, `observedMin` or `observedMax` skips those checks entirely. |
| Observable/recoverable | Pass | A rejected review falls through to the next / null, and the gate reports an unreviewed deviation. |
| Settled/durable | Pass | Pure. |
| Repeatable/economical | Pass | Pure. |

## Per-stage trace

- Tool/schema: `CalibrationDeviationReview`.
- Registration/availability: `CALIBRATION_DEVIATION_REVIEWS` (`1492-1563`).
- Handler: `deviationReviewFor`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: acceptance gate blockers.
- Ledger/NAV: not applicable.

## Verdict

Partially functional. Out-of-range observations are rejected; version scoping is relative to a global constant and is optional per review (F-04-03).
