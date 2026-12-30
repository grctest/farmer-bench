# Stage 2 — Enrollment

## Verdict

**Fully functional for full-field enrollment; partially functional for partial
acres** (source-verified). The handler validates the kind, field ownership/tenure
and acreage; enforces a 12-record cap; blocks active duplicates and same-year
re-enrollment after termination; posts the prorated annual payment immediately
with a once-key; and allocates a monotonic enrollment id.

## Evidence matrix

| Gate | Tool / action + schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted / invariant | Observation / ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Enroll call | `enroll_land_enterprise`; exported schema admits `field_id`, `kind`, `acres` (also `fieldId` via `normalizeToolArgKeys`); `additionalProperties:false` on provider schema, closed migration schema at dispatch | order 158; `operations`, `M/A/E`; available from opening (no prerequisite; `dryRun` accepted) | handler reads `fieldId`/`field_id`, `kind`, `acres` via `stringArgAny`/`numberArg`; calls `enrollLandEnterprise` | posts synchronously; no Night booking | writes `extendedSystems.landEnterprises.enrollments` | ledger: `gov_payments`/`other_income` credit, `cash` debit, once-key `land-payment:<id>`; `finance.cashCents` reset from ledger | `landEnterpriseToolEntries`, `enrollLandEnterprise` | source-verified |
| Kind validation | `kind` must be `isLandEnterpriseId` | handler rejects unknown before engine | returns `UNKNOWN_PRODUCT` + `validKinds` + `bands` | — | no state change | — | `isLandEnterpriseId` | source-verified |
| Tenure eligibility | — | requires owned parcel or non-terminated lease on the parcel with `renewalYearIndex >= clock.yearIndex` | `hasActiveLandTenure` | — | `PRECONDITION_FAILED` (`enablingTool:'create_lease'`) | — | `hasActiveLandTenure` (`land-enterprises.ts:204`) | source-verified |
| Acreage guard | positive finite `acres <= field.acres` | handler passes `numberArg(input,'acres',0)` | `VALIDATION_ERROR` when non-finite, `<=0` or `> field.acres` | — | — | — | `enrollLandEnterprise` (`land-enterprises.ts:241`) | source-verified |
| Record cap | — | `enrollments.length >= FOUNDATION_BOUNDS.maxLandEnrollments` (12) | `RECORD_CAP_EXCEEDED` | — | — | — | `FOUNDATION_BOUNDS.maxLandEnrollments` (`foundation-seams.ts:14`) | source-verified |
| Duplicate guard | — | rejects same-field active enrollment, or a `cycles` row for this field/`yearIndex`, or an existing `enterpriseUse` for a restricting profile | `PRECONDITION_FAILED` | — | — | — | `enrollLandEnterprise` (`land-enterprises.ts:249-263`) | source-verified |
| Payment | engine-derived: `round(acres * rate * remainingDays / 365)`, `remainingDays = max(1, 365 - day + 1)` | — | posts balanced ledger entry; returns `amountCents` | none (enrollment-time authority) | posting once-key | cash increases; income account credited | `enrollLandEnterprise` (`land-enterprises.ts:264-306`) | source-verified |
| Id allocation | `LAND-<kind>-<yearIndex>-<sequence>` | sequence = high-water of enrollment ids and `programsState.funds.land_enrollment_seq` | writes funds counter | — | bounded id, invariant checks uniqueness | — | `nextLandEnrollmentSequence` (`land-enterprises.ts:13`) | source-verified |
| Restriction stamp | conservation easement only | sets `field.enrolledAcres`; sets `field.enterpriseUse` only when `croppingAcresForLandEnterprise <= 0` | — | — | `assertLandEnterpriseState` checks acreage/ids | status view exposes restriction flag | `enrollLandEnterprise` (`land-enterprises.ts:307-323`) | source-verified |

## Trace

1. Provider schema for `enroll_land_enterprise` (via `exportToolSchemas`) was
   introspected: it lists `field_id`, `kind`, `acres`, `action`, `verb` and a
   broad migration set; `kind` and `acres` are admitted. `normalizeToolArgKeys`
   mirrors `field_id → fieldId`; the handler reads both spellings.
2. `enrollLandEnterprise` first calls `sweepExpiredLandEnterprises(state, clock)`
   so a stale prior-year enrollment cannot block a new one, then looks up the
   field (`UNKNOWN_FIELD`).
3. `hasActiveLandTenure` requires either an owned parcel or a live (not
   terminated, not lapsed) lease on the parcel; a bare `leased` label on a
   terminated lease is refused (`PRECONDITION_FAILED`).
4. `acres` is validated finite, `> 0`, `<= field.acres`. `enrolledAcres` is
   rounded to 2 decimals (`Math.round(acres * 100) / 100`).
5. Duplicate guard blocks: an active enrollment on the field, a completed
   `cycle` for the same field in the same year, and an existing `enterpriseUse`
   for a restricting profile.
6. Payment is computed from the persisted band and the remaining days of the
   year, then posted with a once-key. `programsState` keeps the id sequence
   high-water mark.
7. The resulting state is validated by `assertLandEnterpriseState` inside the
   dispatcher guard chain; a single bad record aborts the commit.

## Gaps

- **CF-01 (High, detailed in stage 3)**: partial enrollment pays on the enrolled
  acres but leaves the whole field croppable/yielding.
- **CF-03 (Medium)**: every `PRECONDITION_FAILED` from the engine (no tenure,
  duplicate enrollment, existing `enterpriseUse`) is returned with
  `enablingTool:'create_lease'` in the registry. A duplicate-enrollment refusal
  therefore points the agent at a lease-creating call that cannot help.
- **CF-05 (Medium)**: enrollment does not refuse a field with an existing
  standing crop or pending crop work orders, so an agent can plant first,
  enroll, then harvest the stand.
- **CF-08 (Low)**: `acres` in `(0, 0.005)` rounds `enrolledAcres` to `0`; the
  handler returns `OK` and posts the payment, then the dispatcher rejects the
  commit with `VALIDATION_ERROR`/`INVARIANT_VIOLATION` (`entry.acres <= 0`).
- Runtime probe: not performed.
