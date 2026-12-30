# Stage 5 — Termination and expiry

## Verdict

**Fully functional mechanically; economically exploitable** (source-verified).
Termination frees the field, refunds/previews the clawback, and never rolls cash
below zero. Insufficient funds do **not** reject the termination; the unpaid
clawback becomes `accounts_payable` by design. Expiry sweeps at the year
boundary and frees the field for a fresh annual enrollment. The flat 20%
clawback on a prorated annual payment lets an agent collect 80% of a full-year
rent for a one-day commitment and still crop the field (CF-02).

## Evidence matrix

| Gate | Tool / action + schema | Registration / availability | Handler → engine mutation | Night caller | Persisted / invariant | Observation / ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Terminate | `terminate_land_enterprise`; exported schema admits `enrollment_id` | order 159, `operations`, `M/A/E`, always available | `terminateLandEnterprise(state, id, clock)` | — | removes enrollment; appends `cycles` row | ledger debit enterprise account / credit cash+AP; response `amountCents = -clawbackCents`, `clawbackPreviews` | `terminateLandEnterprise` (`land-enterprises.ts:410`) | source-verified |
| Unknown / expired | — | — | `UNKNOWN_ID`; `PRECONDITION_FAILED` if `expiresYearIndex < clock.yearIndex` | — | — | — | `land-enterprises.ts:418-421` | source-verified |
| Clawback | — | engine-derived `round(annualPaymentCents * 0.2)` | cash pays `min(max(0, cashCents), clawback)`; rest to `accounts_payable`; `finance.cashCents = accountBalanceCents(ledger,'cash')` | — | ledger balanced | no cash below zero; clawback never refused | `terminateLandEnterprise` (`land-enterprises.ts:423-471`) | source-verified |
| Field release | — | for `restrictsCropping` profiles deletes `enterpriseUse` and `enrolledAcres` | — | — | field becomes croppable | — | `land-enterprises.ts:473-484` | source-verified |
| Scheduled cleanup | none | no scheduled items are created by enrollment | — | — | — | — | — | source-verified |
| Annual expiry | `sweepExpiredLandEnterprises` | called on enroll and inside `advanceLandEnterpriseNight` | drops `expiresYearIndex < clock.yearIndex`; clears flags only if no other restricting enrollment remains | events Night tick (year-boundary rollover) | `extendedSystems.landEnterprises.enrollments` filtered | freed field visible in status | `sweepExpiredLandEnterprises` (`land-enterprises.ts:365`) | source-verified |
| Re-enroll next year | `enroll_land_enterprise` | year boundary passes | new enrollment allowed once expired (cycles only block the same year) | — | new id via high-water sequence | new payment posted | `land-enterprises.ts:249-260` | source-verified |
| Same-year re-enroll | — | `cycles` guard | `PRECONDITION_FAILED` | — | cycle row written at termination | — | `land-enterprises.ts:254-257` | source-verified |

## Trace

1. `terminateLandEnterprise` finds the active enrollment, computes the flat 20%
   clawback of `enrollment.annualPaymentCents`, posts a balanced entry
   (enterprise-account debit, cash credit up to available cash, remainder to
   `accounts_payable`), removes the enrollment, and writes a
   `LandEnterpriseCycle` (`paidCents`, `clawedBackCents`, `yearIndex =
   enrolledYearIndex`).
2. Field release is conditional on `profile.restrictsCropping`: the easement
   clears both `enterpriseUse` and `enrolledAcres`; the hunting lease leaves the
   field untouched (it never set them).
3. `sweepExpiredLandEnterprises` removes enrollments whose
   `expiresYearIndex < clock.yearIndex` and deletes the field flags when no
   restricting enrollment remains. The year boundary tick advances the clock to
   `yearIndex+1` in `advancePhase`, so the events-system call on the day-365
   night sweep frees the field for the new year.
4. Re-enrollment after expiry is allowed because the `cycles` guard compares
   `cycle.yearIndex` with `clock.yearIndex`; a prior-year cycle no longer
   matches. A same-year terminate/re-enroll is refused.
5. `assertLandEnterpriseState` requires `clawedBackCents <= paidCents`, unique
   `(fieldId, yearIndex)` cycles, unique enrollment ids, and `acres <=
   field.acres`.

## Gaps

- **CF-02 (High)**: the clawback is `annualPaymentCents * 0.2` regardless of the
  days actually served (the denominator in `remainingDays` only prorates the
  upfront payment for late enrollment, not the exit refund). Enroll on day 1
  (40 ac → 260,000 c), terminate the same day → keep 208,000 c and the field is
  freed for a full crop season. Fix: claw back the unearned share
  (`annualPaymentCents * (365 - daysServed)/365` plus a fee), or a minimum
  holding period.
- **CF-04 (Medium)**: an enrollment whose duty falls on day 365 escapes breach
  because the expiry sweep runs before the duty check (see stage 4).
- No insufficient-funds rejection exists by design: termination always succeeds
  and books the uncovered clawback to `accounts_payable`.
- Runtime probe: not performed.
