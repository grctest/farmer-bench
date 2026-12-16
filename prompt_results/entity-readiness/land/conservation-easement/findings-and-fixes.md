# Findings and fixes — conservation easement

Re-derived from commit `04d291f4c`.

## CE-01 — Critical [source-verified] — enroll/terminate/re-enroll mints 80% of the payment per cycle

- Where: `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` pays the prorated annual amount immediately; `#terminateLandEnterprise` claws back only `EARLY_EXIT_CLAWBACK_SHARE` (0.2) and removes the enrollment; the duplicate-enrollment guard only checks *active* enrollments.
- Why: repeating the cycle in one year yields 80% of the prorated payment each time, unbounded except by the enrollment record cap (which termination resets).
- Fix: make enrollment payment annual and non-refundable except through the documented clawback, and keep a terminated-enrollment record that blocks re-enrollment of the same field in the same year (or claw back 100% of the current-year payment on early exit).
- Positive regression: enroll → terminate → re-enroll in one year pays at most one annual amount minus the clawback.
- Negative regression: a second field still enrolls normally, and the duty breach path still charges once.

## CE-02 — High [source-verified] — the payment is counted twice

- Where: `enrollLandEnterprise` credits `gov_payments` and debits `cash`; `landEnterpriseNavBucket`/`landEnterpriseNavCents` adds `annualPaymentCents` as a NAV asset in `src/farmbench/engine/scoring.ts:822`.
- Why: the same contracted amount is both cash received and an asset.
- Fix: count only the unearned remainder as an asset (accrual), or remove the NAV bucket.
- Positive regression: after payment, NAV increases by the payment once.
- Negative regression: termination removes any remaining unearned asset.

## CE-03 — Medium [source-verified] — `paymentDueDay` is never honoured

- Where: `enrollLandEnterprise` posts at enrollment; `paymentDueDay: 30` is stored but no Night pass pays it.
- Fix: pay on the due day from persisted enrollment, or remove the field and document enrollment-time payment.
- Positive regression: enrolling on day 1 posts nothing until day 30.
- Negative regression: a terminated enrollment before day 30 receives nothing.

## CE-04 — Medium [source-verified] — enrollment does not refuse a standing crop

- Where: `enrollLandEnterprise` checks `enterpriseUse` but not `field.cropStand`.
- Why: acres leave cropping while a crop is still growing, stranding or double-using the stand.
- Fix: refuse with a specific code while a stand is present (or require harvest first).
- Positive regression: a field with a standing crop cannot enroll.
- Negative regression: a fallow field enrolls normally.

## CE-05 — Not verifiable [source-first] — economics

No fixed-seed evidence establishes returns; the 6,500¢/acre band is an estimate and the payment route is currently exploitable.
