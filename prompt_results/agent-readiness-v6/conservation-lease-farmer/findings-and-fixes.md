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
