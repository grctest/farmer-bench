# Findings and fixes - conservation-lease farmer

Evidence classes: source-verified (file:line), committed-artifact,
runtime-probed (none), historical.

## Ranked findings

### L1 - High - land-enterprise NAV line is exposed but never reconciled into NAV total

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/scoring.ts#assembleNav` (`:698`,
  `:700-722`), `src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket`.
- Why: `landEnterpriseReceivable = apply(sums.landEnterprise, 'landEnterprise')`
  is placed in the breakdown (`:748`) but omitted from the `total` sum
  (`:700-722`). The annual payment is also already posted to cash at
  enrollment (`land-enterprises.ts:229-246`), so the exposed line is either a
  double count or a breakdown that does not reconcile to total. Status and
  score cards publish it (`registry/observability.ts:1379-1389`).
- Exact fix: decide the authority. Since the payment is cash on enrollment,
  set the bucket to 0 for already-paid enrollments (or model an actual
  unearned receivable only for a deferred-payment profile) and assert
  `sum(breakdown lines) == total` in `assembleNav`.
- Regression, positive: after enrollment the NAV breakdown reconciles to
  total and `landEnterpriseReceivable` is 0 (or a genuinely unearned amount).
- Regression, negative: a deferred-payment fixture still exposes the
  unearned amount exactly once.
- Re-verified: `src/farmbench/engine/scoring.ts:616` collects the bucket,
  `:698` applies the haircut, `:748` publishes `landEnterpriseReceivable`, and
  the `total` at `:700-722` still omits it; `navAssetTotalCents`
  (`scoring.ts:1116-1139`) and `navLiabilityTotalCents` (`:1142-1144`) omit it
  too, so `reconcileNavBreakdown` passes only because both sides exclude the
  same line (source-verified). The status card still publishes it
  (`registry/observability.ts:1379,1389`). Severity stays High: a published
  NAV line that no total reads is materially misleading.

### L2 - Medium - duty due day is absolute, so late enrollment is breached immediately

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`
  (`:220-227`), `#advanceLandEnterpriseNight` (`:483-490`),
  `#honourLandEnterpriseDuty` (`:426-429`).
- Why: the duty stores `dueDay: profile.dutyDueDay` (120 for easements, 90 for
  hunting). Enrolling on day 200 makes the duty already overdue: `honour`
  returns `DUTY_OVERDUE` and the next Night marks it breached and claws back.
- Exact fix: derive the first duty due day from the enrollment day (for
  example `min(365, enrolledDay + window)`) or skip a duty whose due day has
  already passed at enrollment.
- Regression, positive: enrolling on day 200 yields a duty due later in the
  season, not an immediate breach.
- Regression, negative: enrolling before the due day still breaches when the
  day passes unacknowledged.
- Re-verified: the duty is created with `dueYearIndex: clock.yearIndex` and
  `dueDay: profile.dutyDueDay` (`land-enterprises.ts:220-227`), `honour`
  rejects when `clock.day > due.day` (`:426-429`), and the Night pass marks it
  breached (`:483-489`) (source-verified).

### L3 - Medium - breach clawback is cash-capped and the shortfall is forgiven

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/land-enterprises.ts#advanceLandEnterpriseNight`
  (`:492-500`).
- Why: `clawbackCents = min(cashCents, computed)`. A breach with less cash
  than owed posts only the available cash and leaves no obligation or
  receivable, so the remaining debt vanishes.
- Exact fix: post the full clawback to cash (allowing a negative balance if
  that is the model) or record the shortfall as an obligation via
  `postLedgerEntry` to an obligations account.
- Regression, positive: a breach with insufficient cash leaves a recorded
  obligation equal to the shortfall.
- Regression, negative: a fully funded breach leaves no obligation.
- Re-verified: `clawbackCents = Math.min(next.finance.cashCents, ...)`
  (`land-enterprises.ts:492-500`); no payable or obligation is posted for the
  shortfall (source-verified).

### L4 - Medium - `paymentDueDay` is published and persisted but never consumed

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES`
  (`:71`, `:80`), `#publishedLandEnterpriseBands` (`:104`),
  `#enrollLandEnterprise` (`:218`).
- Why: the annual payment is posted at enrollment, while `paymentDueDay` is
  carried on the profile and the enrollment (`LandEnrollment.paymentDueDay`)
  but no reader was found. An agent cannot tell whether the day means
  anything.
- Exact fix: either remove `paymentDueDay` from the published bands and
  enrollment, or defer the payment posting to that day with a scheduled
  receivable.
- Regression, positive: status no longer advertises a date that does nothing
  (or the payment posts on that date).
- Regression, negative: enrollment still credits cash exactly once.
- Re-verified: `paymentDueDay` exists at `land-enterprises.ts:71,80,93,104,
  139,218` and a repo-wide grep finds no other reader; the bands now also
  publish `paymentAuthority: 'enrollment'` (`:94-105`), which documents the
  immediate posting but does not make `paymentDueDay` meaningful
  (source-verified).

### L5 - Medium - partial enrollment is invisible to `enterpriseUse`-only gates

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`
  (`:247-263`), `src/farmbench/engine/agronomy.ts#croppingFractionForField`,
  `src/farmbench/tools/registry-work-order-planting.ts` (`:594`),
  `src/farmbench/engine/animal-enterprises.ts` (`:341`),
  `src/farmbench/engine/perennial-blocks.ts` (`:348`).
- Why: `enterpriseUse` is set only when the whole field is committed
  (`:250-260`). Plant/harvest orders are gated by `croppingAcres` in
  `zone-fanout.ts:40-61`, but the work-order planting path, animal
  enterprises and perennial blocks check only `enterpriseUse !== undefined`,
  so they can use acres that are enrolled in a conservation easement.
- Exact fix: have every field-using path consult
  `croppingAcresForLandEnterprise(field)` (or a shared
  `fieldEnterpriseBusy(field)` predicate) instead of `enterpriseUse`.
- Regression, positive: a partially enrolled field rejects an animal
  enterprise/perennial block on the enrolled acres.
- Regression, negative: a hunting lease leaves the field fully usable.
- Re-verified: `enterpriseUse` is still set only when
  `croppingAcresForLandEnterprise(...) <= 0` (`land-enterprises.ts:247-263`),
  while `registry-work-order-planting.ts:594`, `animal-enterprises.ts:341`,
  `perennial-blocks.ts:348` and `machinery/hire-contractor.ts:286` gate only on
  `field.enterpriseUse !== undefined` (source-verified). `agronomy.ts:1188-1206`
  does use the acre-level value, and `landEnterpriseOpportunityRelevance`
  (`land-enterprises.ts:707-718`) also treats a partially enrolled field as
  plantable, so the scope is slightly wider than the original list.

### L6 - Low - land-enterprise invariant does not check expiry, duplicate field or acreage

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState`
  (`:1644-1673`).
- Why: it validates id uniqueness, kind, field existence, positive acres and
  `expiresYearIndex >= enrolledYearIndex`, but not `acres <= field.acres`,
  one active enrollment per field, or that an expired entry was swept.
- Exact fix: add `entry.acres <= field.acres`, a per-field active set, and
  `entry.expiresYearIndex >= state.clock.yearIndex` when asserting a loaded
  state.
- Regression, positive: a hand-edited state with two enrollments on one field
  throws.
- Regression, negative: a valid single enrollment passes.
- Re-verified: `assertLandEnterpriseState` (`invariants-extra.ts:1644-1673`)
  checks id uniqueness, kind, field existence, positive acres, enrolled-day
  bounds, `expiresYearIndex >= enrolledYearIndex` and safe-integer payment, but
  still not `acres <= field.acres`, one active enrollment per field, or an
  unswept expired entry (source-verified).

### L7 - Low - enrollment id uniqueness depends on a mutable program counter

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/land-enterprises.ts#nextLandEnrollmentSequence`
  (`:15-28`), `#terminateLandEnterprise` (`:376`).
- Why: the sequence is max(existing id suffixes, `land_enrollment_seq`) + 1.
  Termination removes ids without updating the counter, so a restored or
  migrated save whose counter is missing can reuse an id that a prior
  enrollment had.
- Exact fix: keep a monotonic counter that is only incremented, or derive the
  suffix from the persisted counter alone (never the surviving ids).
- Regression, positive: enroll, terminate, enroll again yields two distinct
  ids.
- Regression, negative: a normal second enrollment still increments.
- Re-verified: `nextLandEnrollmentSequence` (`land-enterprises.ts:15-28`) takes
  `max(surviving id suffixes, land_enrollment_seq) + 1`; the counter is written
  on enrollment (`:274-279`) and `terminateLandEnterprise` (`:341-406`) never
  updates it (source-verified).

## New findings (enhancement pass)

### NEW-01 - High - annual payment is not prorated by remaining days in the year

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`
  (`:205-208`, `:219`), `#sweepExpiredLandEnterprises` (`:302-309`).
- Why: the payment is `round(acres * annualPaymentCentsPerAcre)` regardless of
  `clock.day`, and `expiresYearIndex: clock.yearIndex` means the term ends at
  the next year boundary. Enrolling on day 300 (or 364) pays the full annual
  rent for a few weeks, and a hunting lease imposes no cropping restriction at
  all. For an easement the day-90/120 duty is already overdue, so the Night
  breach claws back only 20%: a late enrollment still nets 80% of a full
  annual payment for a fraction of a year. The per-field duplicate guard caps
  this to one enrollment per field per year, but it is economically
  exploitable and repeats every year.
- Exact fix: prorate the first payment by remaining days
  (`annualPaymentCents * (365 - clock.day + 1) / 365`, floored), or restrict
  enrollment to an opening window and reject after it, or make the term run a
  full 365 days from enrollment. If the term is extended, keep the duty due day
  derived from the enrollment day (L2).
- Regression, positive: enrolling on day 300 pays the prorated remainder, not
  the full band.
- Regression, negative: a day-1 enrollment still pays the full annual band and
  a hunting lease still leaves cropping untouched.

### NEW-02 - Medium - status view reports hunting-lease acres as uncroppable

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/land-enterprises.ts#landEnterpriseStatusView`
  (`:665-677`), `#croppingAcresForLandEnterprise` (`:39-44`).
- Why: `enrolledAcresByField` computes
  `croppableAcres = croppingAcresForLandEnterprise({ acres: field.acres,
  enrolledAcres: entry.acres })` for every enrollment, including
  `hunting_lease`. But `field.enrolledAcres` is only written for
  `restrictsCropping` kinds (`:247-263`), so a hunting-lease field is fully
  croppable while the status payload says `acres - leaseAcres`. An agent making
  an opportunity-cost decision from status will understate the crop area.
- Exact fix: report `enrolledAcres`/`croppableAcres` from the persisted field
  (`field.enrolledAcres ?? 0`) or skip non-restricting kinds in this list; add
  a test asserting a hunting lease leaves `croppableAcres === field.acres`.
- Regression, positive: after a hunting lease, status reports full croppable
  acres and the field is plantable.
- Regression, negative: a partial conservation easement still reports
  `field.acres - enrolledAcres`.

## Enhancement pass summary

| ID | Disposition | Evidence |
| --- | --- | --- |
| L1 | Confirmed (High) | `scoring.ts:616,698,748`; total `:700-722` omits it |
| L2 | Confirmed (Medium) | `land-enterprises.ts:220-227,426-429,483-489` |
| L3 | Confirmed (Medium) | `land-enterprises.ts:492-500` |
| L4 | Confirmed (Medium) | `land-enterprises.ts:71,80,104,218`; no reader |
| L5 | Confirmed (Medium, scope widened) | `land-enterprises.ts:247-263,707-718`; 4 `enterpriseUse`-only gates |
| L6 | Confirmed (Low) | `invariants-extra.ts:1644-1673` |
| L7 | Confirmed (Low) | `land-enterprises.ts:15-28,274-279` |
| NEW-01 | New (High) | `land-enterprises.ts:205-208,219,302-309` |
| NEW-02 | New (Medium) | `land-enterprises.ts:39-44,665-677` |

Counts: 7 confirmed, 0 corrected, 0 invalidated, 2 new. No proposed fix was
wrong as written; L2's fix and NEW-01 must be applied together (deriving the
duty day from enrollment without prorating the payment would enlarge the
exploit).
