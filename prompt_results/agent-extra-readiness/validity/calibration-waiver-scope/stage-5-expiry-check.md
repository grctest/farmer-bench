# Stage 5 - Expiry check

Does an expired review stop keeping a band green?

## What the loop expects

A review with `expiresOn` before the evaluation date must not waive.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `expiresOn` field (`calibration.ts:1485-1486`). |
| Reachable | Pass | Checked in `deviationReviewFor` (`1605-1607`). |
| Executed | Pass | String comparison `review.expiresOn < asOf`. |
| Effective | Partial | Works when `asOf` is after the expiry, but the default `asOf` is the pinned `CALIBRATION_REVIEW_AS_OF = '2026-11-14'` (`calibration.ts:1567`, `1412`, `1581`), not the current date. A waiver expiring between that pinned date and today still applies through the default callers. |
| Observable/recoverable | Pass | A rejected review yields an "unreviewed out-of-band deviation" blocker. |
| Settled/durable | Pass | Pure. |
| Repeatable/economical | Pass | Pure. |

## Per-stage trace

- Tool/schema: `deviationReviewFor(..., asOf)`.
- Registration/availability: `calibration.ts`.
- Handler: `calibrationAcceptanceGate`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: blockers.
- Ledger/NAV: not applicable.

## Verdict

Partially functional. Expiry logic exists and is unit-tested with an explicit later date (`tests/unit/validity/recompute.test.ts:98-99`), but production callers use the pinned default date (F-04-02).
