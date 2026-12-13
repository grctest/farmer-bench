# Findings and fixes - hunting lease / conservation easement

Severity counts: **High 1 / Medium 1 / Low 2**. Source-verified from the current tree; no
dispatcher probe was run (`--seed 1` intended, not executed), so no runtime ledger delta is
claimed.

Defect classes ranked separately: mint defect, inert gate, dead/missing driver,
notice-only gate, silent default, caller-supplied authority.

---

## F67-01 - High - Mint defect: enroll/terminate cycles repeat the annual payment

`enrollLandEnterprise` books a prorated annual payment immediately
(`src/farmbench/engine/land-enterprises.ts:204-246`) with the once key
`land-payment:<enrollmentId>`. `terminateLandEnterprise` claws back only 20%
(:360-366) and deletes the enrollment (:401-413). Enrollment only rejects a field with an
**active** enrollment (:193-200), and each enrollment id increments
(:209-211, :274-280), so the once key never repeats. A loop
`enroll -> terminate -> enroll` on one field nets 80% of the payment per cycle, unbounded
within the 40-event/record caps (which do not apply because terminated rows are removed).

Live-caller chain: `enroll_land_enterprise` (`tools/registry/land-enterprises.ts:20-62`)
-> `enrollLandEnterprise` -> ledger; `terminate_land_enterprise` (:64-93) ->
`terminateLandEnterprise` -> ledger.

Fix: persist a per-field/kind/year payment marker and refuse re-enrollment after
termination in the same year (or claw back 100% inside a minimum holding period).

---

## F67-02 - Medium - NAV double count: the settled annual payment is booked again as an asset

`landEnterpriseNavBucket` (`land-enterprises.ts:736-745`) sums `annualPaymentCents` for
active enrollments. `scoring.ts:856` feeds it into the `landEnterpriseReceivable` line
(:979, :1029). The payment already settled to cash at enrollment and the enrollment
expires in the same year, so there is no receivable left - the same cents count in cash
and as an asset. After the cash is spent, the phantom asset remains.

Fix: remove the line, or recognize only an actual unpaid receivable with a matching
ledger balance.

---

## F67-03 - Low - Dead field: `paymentDueDay` is published but never read

`LAND_ENTERPRISES` stores `paymentDueDay` (30 for easements, 60 for hunting leases) and
`publishedLandEnterpriseBands` exposes it (`land-enterprises.ts:63-107`), but the payment
posts at enrollment and no driver reads the due day. `paymentAuthority: 'enrollment'`
documents the immediate mode, leaving the day field decorative and able to mislead an
agent planning around it.

Fix: drop the field or schedule the payment on the due day through a Night driver.

---

## F67-04 - Low - Partial enrollment does not commit the field for planting

`enrollLandEnterprise` sets `enterpriseUse` only when the enrolled acres fully consume the
field (`land-enterprises.ts:247-263`), and planting gates on `enterpriseUse`
(`tools/registry-work-order-planting.ts:624-632`). A partial enrollment leaves the field
plantable, so the same acres can carry a stand and an easement payment; enrollment also
does not check for an existing stand.

Fix: refuse enrollment on a field with a live stand, and gate planting on
`croppingAcresForLandEnterprise(field) > 0` with a named reason.

---

## What already works (not findings)

- Two published bands with named ledger accounts and prorated engine payment
  (`land-enterprises.ts:63-107, :204-246`).
- Duty due days, acknowledgement, overdue refusal, Night breach and clawback with notice
  (`land-enterprises.ts:433-607`; caller `events.ts:1237`).
- Acre commitment reaches agronomy and zone fanout
  (`agronomy.ts:1212, :1221-1222, :2061`; `zone-fanout.ts:45, :67`).
- Status view publishes bands, enrollments, alerts and enrolled/croppable acres
  (`land-enterprises.ts:697-724`).
- Termination clears the field and carries any unpaid clawback to `accounts_payable`
  (`land-enterprises.ts:348-431`).
