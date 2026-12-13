# Stage 3 - Enrollment

`enrollLandEnterprise` must bind one parcel to one enterprise with a unique id, and a second enrollment on the same acres must fail cleanly.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| One state-bound record | Pass | source-verified | `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise:174-299` writes `extendedSystems.landEnterprises.enrollments` |
| Unique id | Pass | source-verified | `#nextLandEnrollmentSequence:15-28` reads ids plus `land_enrollment_seq`; id `LAND-<kind>-<year>-<seq>` (`:210-211`) |
| Duplicate same field same year rejects | Pass | source-verified | `:193-200` returns `PRECONDITION_FAILED` while an enrollment with `expiresYearIndex >= clock.yearIndex` exists |
| Acres are bounded | Pass | source-verified | `:186-188` requires `0 < acres <= field.acres` |
| Record cap | Pass | source-verified | `:190-192` against `FOUNDATION_BOUNDS.maxLandEnrollments` |
| Double enrollment on the same acres after termination is refused | **No** | source-verified | `terminateLandEnterprise` removes the record and clears the field flags (`:348-431`); the next `enrollLandEnterprise` sees no prior enrollment and succeeds |
| Re-enrollment cannot re-collect the payment | **No** | source-verified | Each enrollment posts its own prorated payment (`:204-246`); the clawback is only 20% (`EARLY_EXIT_CLAWBACK_SHARE:113`, `:360-362`) |

## Full trace

- **Public tool:** `enroll_land_enterprise`, `terminate_land_enterprise` (`src/farmbench/tools/registry/land-enterprises.ts:19-93`).
- **Handler:** `enrollLandEnterprise`, `terminateLandEnterprise`.
- **Mutation:** enrollment array, field flags, ledger, cash, sequence counter (`land-enterprises.ts:264-296`).
- **Night caller:** `advanceLandEnterpriseNight` for expiry only (`events.ts:1237`).
- **Observation:** `landEnterpriseStatusView.enrollments` (`land-enterprises.ts:700-724`).
- **Ledger effect:** `gov_payments` credit / `cash` debit at enrollment (`:229-246`).
- **Source symbols:** `nextLandEnrollmentSequence`, `enrollLandEnterprise`, `terminateLandEnterprise`.
- **Evidence class:** source-verified.

## Analysis

Within one enrollment the identity is solid: ids are monotonic across a persisted counter, the same field is blocked for the year, and the record is bounded. The guard is not durable across termination. Because terminate restores the field and deletes the record, the same agent can enroll again immediately. On day 1 that is a full second payment for an 80% net gain; the loop can be repeated for as many rounds as the dispatcher budget allows. That is a money-minting path, not a bookkeeping quirk.

## Stage findings

- **CE-01 (Critical):** terminate-then-re-enroll mints 80% of the annual payment per cycle.
