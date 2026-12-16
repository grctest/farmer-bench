# Stage 4 - Termination

- Status: **mint defect**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured - the exploit below is derived from source, not run.
- Symbols inspected: `land-enterprises.ts#terminateLandEnterprise` (342-430), `EARLY_EXIT_CLAWBACK_SHARE` (published 0.2), enroll guard (`:189-196`), `src/farmbench/tools/registry/land-enterprises.ts#terminate_land_enterprise` (67-95).

## What works

Termination is a real mutation: it debits the income account by the clawback, credits cash for what it can and `accounts_payable` for the rest, removes the enrollment, and clears `enterpriseUse`/`enrolledAcres` from the field.

## What is broken

- The full prorated annual payment is posted at enrollment, but termination claws back only `round(annualPayment × 0.2)` (`:354-361`) - not the unearned remainder.
- After termination the enrollment is removed, and the re-enroll guard (`:189-196`) only looks at live enrollments, so the same field can be enrolled again immediately in the same year.
- Result: enroll (collect the prorated payment) then terminate (repay 20%) and repeat - roughly 80% of the prorated payment per cycle, a repeatable cash mint. Enrolling on day 1 and terminating on day 2 leaves 80% of a full year's rent for one day of committed acres.

## Fix

Claw back the unearned prorated payment (`annualPayment × remainingDays / term`) plus the published penalty share, keep a terminated marker per field-year to block re-enrollment, and pay the annual amount on `paymentDueDay` instead of up front.
