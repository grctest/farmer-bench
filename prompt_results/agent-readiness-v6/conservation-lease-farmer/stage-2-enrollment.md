# Stage 2 - Enrollment

Goal: trace `enroll_land_enterprise` with `fieldId`, `kind`, positive
`acres`; verify kind handling, field eligibility, record caps, duplicate
guards, immediate annual cash posting and bounded enrollment IDs.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `enroll_land_enterprise`, phase `M/A/E`, operations (`registry/land-enterprises.ts:20-62`) |
| Reachable | Pass | Requires an existing field and positive acres |
| Executed | Pass | Handler validates kind then calls `enrollLandEnterprise` (`:33-50`) |
| Effective | Pass | Posts annual payment and stores enrollment (`land-enterprises.ts:229-295`) |
| Observable/recoverable | Pass | `UNKNOWN_PRODUCT` returns validKinds/bands; `UNKNOWN_FIELD`, `VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `PRECONDITION_FAILED` |
| Settled/durable | Pass | Persisted in `extendedSystems.landEnterprises.enrollments` |
| Repeatable/economical | Partial | `paymentDueDay` is persisted but unused |

## Trace

- Tool/schema: `enroll_land_enterprise`, `fieldId`/`field_id`, `kind`,
  `acres` (`registry/land-enterprises.ts:29-49`).
- Handler: `enrollLandEnterprise` (`engine/land-enterprises.ts:169`).
- Validation: acres finite, `> 0`, `<= field.acres` (`:181-183`); record cap
  `FOUNDATION_BOUNDS.maxLandEnrollments` (`:185-187`); duplicate field guard
  (`:188-195`); cropping-conflict guard for restricting kinds (`:196-204`).
- Payment: `annualPaymentCents = round(acres * band)` and a ledger entry
  credit `gov_payments`/`other_income`, debit `cash` (`:205-246`).
- ID: `LAND-${kind}-${yearIndex}-${sequence}` where sequence is
  max(existing id suffixes, program counter) + 1 (`:15-28`, `:209-211`).
- Persisted state: enrollment plus `programsState.funds.land_enrollment_seq`.
- Source symbols: `#enrollLandEnterprise`, `#nextLandEnrollmentSequence`.
- Evidence class: source-verified.

## Notes

- `expiresYearIndex` is set to the enrollment year (`:219`), so the term
  expires at the next year boundary.
- `paymentDueDay` is stored (`:218`) but no consumer was found; the payment
  is posted immediately (finding L4).
