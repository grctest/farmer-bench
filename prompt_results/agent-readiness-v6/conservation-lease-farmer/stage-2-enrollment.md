# Stage 2 — Enrollment

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `enroll_land_enterprise` with `fieldId`, `kind`, positive `acres` validate ownership, cap records, guard duplicates and post the annual cash immediately with bounded ids?

## Trace

| Element | Value |
|---|---|
| Public tool | `enroll_land_enterprise` (`landEnterpriseToolEntries`) |
| Engine | `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (170) |
| Validation | field exists; `acres` finite, > 0, ≤ field acres; enrollment cap `FOUNDATION_BOUNDS.maxLandEnrollments`; duplicate guard `entry.fieldId === fieldId && entry.expiresYearIndex >= clock.yearIndex`; conservation requires `field.enterpriseUse === undefined` |
| Payment | `annualPaymentCents = round(acres × rate × remainingDays/365)` where `remainingDays = 365 - day + 1`; posted immediately as account credit / cash debit behind a `land-payment:<id>` once key |
| Id | `LAND-<kind>-<year>-<sequence>` from persisted sequence |
| Persisted state | `extendedSystems.landEnterprises.enrollments`, field `enrolledAcres`, `enterpriseUse` when fully committed
| Ledger/NAV | cash increases once per enrollment
| Invariant | `assertLandEnterpriseState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled **fail at the lifecycle level**; Repeatable **exploit**.

## Defect (CL-1)
The duplicate guard only sees entries still present. `terminate_land_enterprise` deletes the entry and claws back 20% (`EARLY_EXIT_CLAWBACK_SHARE = 0.2`, line 109), so enroll → terminate → enroll in the same year nets 80% of the prorated annual payment per cycle - an unbounded cash mint. Only limited by the per-cycle prorating and cash for the clawback (which the cycle itself funds).
