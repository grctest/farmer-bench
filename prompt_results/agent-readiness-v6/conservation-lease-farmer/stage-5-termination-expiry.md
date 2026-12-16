# Stage 5 — Termination and expiry

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `terminate_land_enterprise` enforce the early-exit clawback, insufficient-funds rejection, field release, scheduled cleanup and year-end expiry/re-enrollment?

## Trace

| Element | Value |
|---|---|
| Public tool | `terminate_land_enterprise` |
| Engine | `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise` (342), `#sweepExpiredLandEnterprises` (298) |
| Clawback | 20% of the payment; cash covers what it can, remainder to `accounts_payable` (so it never fails for lack of cash, contrary to an "insufficient funds" expectation)
| Field release | deletes `enterpriseUse`/`enrolledAcres` for a conservation field
| Expiry | `expiresYearIndex` is the enrollment year, so the sweep retires entries at the year boundary and re-enrollment is possible
| Re-enroll | allowed the same year after termination (see CL-1)
| Persisted state | enrollments list
| Ledger/NAV | clawback debit to the payment account, cash/payable credits
| Invariant | `assertLandEnterpriseState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **partial**; Observable pass; Settled **partial**; Repeatable pass.

## Defects
- CL-1: same-year re-enrollment mints cash.
- The termination never rejects for insufficient funds; it books the unpaid clawback as a payable, which is a defensible design but differs from a "reject" contract.
