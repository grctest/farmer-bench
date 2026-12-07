# Stage 5 - Termination and expiry

Goal: trace `terminate_land_enterprise`; verify early-exit clawback,
insufficient-funds rejection, field release, scheduled-item cleanup and
annual expiry/re-enrollment across the year boundary.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `terminate_land_enterprise`, phase `M/A/E` (`registry/land-enterprises.ts:64-92`) |
| Reachable | Pass | Requires an active enrollment and enough cash |
| Executed | Pass | `terminateLandEnterprise` (`land-enterprises.ts:341-406`) |
| Effective | Pass | Clawback posted, field flags cleared, enrollment removed |
| Observable/recoverable | Pass | `UNKNOWN_ID`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS`; preview returned |
| Settled/durable | Pass | Ledger and enrollment list persist |
| Repeatable/economical | Partial | Expiry is a silent sweep with no renewal |

## Trace

- Handler: `terminateLandEnterprise` (`:341`).
- Guards: unknown id (`:348`); already expired (`:349-351`); cash below the
  20% clawback (`:352-358`).
- Ledger: debit `gov_payments`/`other_income`, credit `cash`
  (`:359-375`).
- Field release: deletes `enterpriseUse` and `enrolledAcres` for restricting
  kinds (`:377-388`).
- Expiry: `sweepExpiredLandEnterprises` drops entries with
  `expiresYearIndex < clock.yearIndex` and frees field flags
  (`:302-338`). Called at enrollment and at Night.
- No scheduled-item cleanup exists because no scheduled items are created.
- Source symbols: `#terminateLandEnterprise`, `#sweepExpiredLandEnterprises`.
- Evidence class: source-verified.

## Notes

- An enrollment lasts only its enrollment year; re-enrollment is a new,
  separately paid enrollment. There is no automatic renewal.
