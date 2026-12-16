# Stage 2 - Enrollment

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `land-enterprises.ts#enrollLandEnterprise` (170-260), `LAND_ENTERPRISES` accounts, `src/farmbench/tools/registry/land-enterprises.ts#enroll_land_enterprise` (23-60).

## What works

- The payment is engine-derived: `acres × profile.annualPaymentCentsPerAcre × remainingDays / 365`, rounded - the caller supplies only field id, kind and acres, so a forged per-acre rate is ignored by construction.
- The ledger posts `cash` debit against the profile's named account (`gov_payments` for the easement, `other_income` for the hunting lease), so the two enterprises are distinguishable in the journal.
- The enrollment record stores acres, payment, due day, expiry and one duty; for cropping-restricting kinds it stamps `field.enterpriseUse` and `enrolledAcres` on the field.
- Duplicate active enrollment on the same field is refused; acreage above the field is refused.

## What is broken

No enrollment defect: real cash, real field mutation, bounded records.

## Fix

None.
