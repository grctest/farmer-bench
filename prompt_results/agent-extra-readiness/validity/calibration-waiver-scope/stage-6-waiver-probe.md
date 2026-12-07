# Stage 6 - Waiver probe

Attach an out-of-range and a wrong-sourceVersion review; does the band still pass?

## What the loop expects

Both should be rejected, leaving the band red.

## Probe result (source reasoning)

- **Out-of-range review:** rejected. `observed < observedMin` or `observed > observedMax` returns false from the predicate (`calibration.ts:1593-1604`), so `deviationReviewFor` returns null and `calibrationAcceptanceGate` records `unreviewed out-of-band deviation` (`1436-1449`). Covered by `tests/unit/validity/recompute.test.ts:105-106`.
- **Wrong `sourceVersion`:** rejected only if the review names a version different from `CALIBRATION_REVIEW_SOURCE_VERSION` (`packet-v1`). A review that specifies `sourceVersion: 'packet-v2'` is rejected; a review that omits `sourceVersion` is accepted (`1587-1592`).
- **Expired review:** rejected only when `asOf` is past `expiresOn` (stage 5).

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Review type and constants. |
| Reachable | Pass | `calibrationAcceptanceGate(results, reviews, asOf)`. |
| Executed | Pass | Reasoned from source; unit coverage exists for the range and expiry cases. |
| Effective | Partial | Range yes; source version only partially; expiry date-dependent. |
| Observable/recoverable | Pass | Blocker strings name the band. |
| Settled/durable | Pass | Pure. |
| Repeatable/economical | Pass | Pure. |

## Per-stage trace

- Tool/schema: `CalibrationDeviationReview`.
- Registration/availability: `CALIBRATION_DEVIATION_REVIEWS`.
- Handler: `calibrationAcceptanceGate`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: blockers.
- Ledger/NAV: not applicable.

## Verdict

Partially functional. The out-of-range probe is correctly rejected; the wrong-version probe is only rejected when the review states a differing version (F-04-03).
