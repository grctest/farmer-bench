# Stage 2 — Eligibility and enrolment

Verify CRP uses the `program_eligible` parcel flag and the `crp:*` conflict rules in `programs.ts`, and that `crp_planting` violations are rejected by a real tool. Do not apply the ARC/PLC AGI ceiling or payment limit to CRP.

## Evidence matrix

| Gate | Where | Behaviour | Evidence class |
|---|---|---|---|
| Catalog eligibility | `enroll_crp` inline (`catalogParcel.features.includes('program_eligible')`) | rejects non-eligible or unknown parcel (`VALIDATION_ERROR` + `rejectionCode: PARCEL_NOT_PROGRAM_ELIGIBLE`) | source-verified |
| Tenure | `enroll_crp` (`held.tenure === 'owned'` or leased with an active `leaseId`) | rejects leased parcel without active lease | source-verified |
| Duplicate enrolment | `enroll_crp` (`applications.includes('crp:<parcel>')`) | `ALREADY_ENROLLED`, no state change | source-verified |
| Stacking conflicts | `src/farmbench/engine/programs.ts#programStackingConflict` (`eqip:crp`, `crp:arc`, `crp:plc` both directions) | `PROGRAM_CONFLICT` with `conflictsWith`; excludes non-program application prefixes | source-verified |
| Alternative conflict path | `src/farmbench/engine/programs.ts#crpConservationConflict` (cut off `crp:<parcel>` and `crp_paid:<year>`) | used by ecosystem-credit claims, EQIP-style claims and financial-lifecycle | source-verified |
| `crp_planting` violation | `src/farmbench/tools/registry-work-order-planting.ts` (recordViolation `kind: 'crp_planting'`) | planting is **not blocked** (free will); a violation record is written and re-used by EQIP/FSA election `CONSERVATION_NONCOMPLIANCE` gates | source-verified |
| AGI ceiling / payment limit | `src/farmbench/engine/programs.ts#fsaEligibility` (AGI ceiling) and `plcPaymentCents`/`arcPaymentCents` (payment limit) | **not** applied to CRP (`enroll_crp` never calls `fsaEligibility` or the payment-limit helpers) | source-verified |
| Signup window / day-30 enrolment deadline | `src/farmbench/engine/programs.ts#crpEnrollmentGateCode` (`SIGNUP_WINDOW_CLOSED`) | **unreachable**: no production caller passes gate inputs; `enroll_crp` never checks `FSA_ENROLMENT_DEADLINE_DAY` or `fsaSignupOpen` | source-verified |
| Schema parity | `exportToolSchemas()['enroll_crp']` | admits `parcelId` only; **does not admit `leaseId`**, though the handler reads `leaseId`/`lease_id` and the description demands it | source-verified |

## End-to-end trace

- **Public tool / action**: `enroll_crp` (domain `leases`, phase `M/A/E`), `unenroll_crp` (same), `apply_grant` (`programs`, `program_id: 'crp'` → `UNSUPPORTED` + `enrollingTool: 'enroll_crp'` + `eligibleParcels`).
- **Registration / availability**: one entry each; no `available` predicate; reachable from day 1 in morning/afternoon/evening.
- **Handler**: `src/farmbench/tools/registry/leases.ts` order 30 (`enroll_crp`), order 31 (`unenroll_crp`); `src/farmbench/tools/registry/programs.ts` `apply_grant` CRP redirect branch.
- **Engine mutation**: `programsState.applications.push('crp:<parcelId>')`; leased parcels gain `conservationRestriction.code = 'CRP_COVER'`.
- **Scheduler / Night caller**: `crpRentalNight` consumes the application key; `conservationRestriction` also removes the leased field from agronomy crop development (`src/farmbench/engine/agronomy.ts:1339`).
- **Persisted state / invariants**: `assertProgramsState` validates the key shape and fund values only.
- **Observation / alert**: `apply_grant` discloses `eligibleParcels`; `get_programs` discloses enrolled parcel ids only after enrolment.
- **Ledger / NAV settlement**: none at enrolment.
- **Exact source symbols**: `programStackingConflict`, `programStackingAllowed`, `crpConservationConflict`, `crpEnrollmentGateCode`, `crpEnrollmentEffects`, `recordViolation('crp_planting')`.

## Stage verdict

**Partially functional.**

- The `program_eligible` feature gate works (a non-eligible parcel such as `river_bottom_80` is rejected, an eligible one accepted) and the `crp:*` stacking rules are live.
- The AGI ceiling and payment limit are correctly *not* applied to CRP.
- `crp_planting` is not "rejected by a real tool": planting is allowed and recorded (free-will design); the violation is only used to block *other* programmes (EQIP / FSA elections). That is a deliberate divergence from the prompt's wording and should be documented as such.
- The signup-window / enrolment-deadline gate exists only as dead vocabulary in `crpEnrollmentGateCode`.
- The exported provider schema omits `leaseId`, so the documented leased-parcel enrolment path is not expressible by a schema-driven agent.
